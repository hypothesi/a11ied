/*
 * Live updates for the audit dashboard. The dashboard is one file, so this module is
 * inlined into it. It fetches the page again on a timer and replaces only the parts that
 * changed, so a reader keeps their scroll position, selected text, and keyboard focus,
 * and can pause the updates. Without the script the page reloads itself instead.
 */
const MS_PER_SECOND = 1000;
const DISMISSED_UPDATE_KEY = 'a11ied-dashboard-dismissed-update';
const FOCUSABLE = 'a[href], button, [tabindex]';
const CONNECTION_LOST =
   'The dashboard server cannot be reached. Showing the last update and retrying.';
const CONNECTION_RESTORED = 'Connected again. Live updates resumed.';
const clock = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' });
const calendar = new Intl.DateTimeFormat(undefined, {
   dateStyle: 'medium',
   timeStyle: 'short',
});

/** The controls the script updates, or nothing when the page is a static snapshot. */
function findControls() {
   const live = document.querySelector('[data-dash-live]');
   if (!(live instanceof HTMLElement)) {
      return;
   }
   return {
      announcer: document.querySelector('[data-dash-announcer]'),
      button: live.querySelector('[data-dash-pause]'),
      live,
      seconds: Number(live.dataset.refreshSeconds),
      state: live.querySelector('[data-dash-state]'),
   };
}

/** Rewrites the UTC times under `root` in the viewer's time zone. */
function showLocalTimes(root) {
   for (const time of root.querySelectorAll('time[data-dash-time]')) {
      const format = time.dataset.dashTime === 'time' ? clock : calendar;
      time.textContent = format.format(new Date(time.dateTime));
   }
   for (const zone of root.querySelectorAll('[data-dash-zone]')) {
      zone.textContent = 'your local time';
   }
}

/** Storage can be blocked, so a failure only means the notice comes back on reload. */
function readDismissedUpdate() {
   try {
      return localStorage.getItem(DISMISSED_UPDATE_KEY) ?? '';
   } catch {
      return '';
   }
}

function saveDismissedUpdate(version) {
   try {
      localStorage.setItem(DISMISSED_UPDATE_KEY, version);
   } catch {
      // The notice is still hidden until the page reloads.
   }
}

/** Hides the update notice the reader dismissed. A newer version shows it again. */
function hideDismissedUpdate(root) {
   const notice = root.querySelector('[data-dash-update]');
   if (
      notice instanceof HTMLElement &&
      notice.dataset.dashUpdate === readDismissedUpdate()
   ) {
      notice.hidden = true;
   }
}

/** Moves focus to the page heading, so it is not lost with the removed button. */
function dismissUpdate(event) {
   const button = event.target.closest('[data-dash-update-dismiss]');
   const notice = button?.closest('[data-dash-update]');
   if (!notice) {
      return;
   }
   saveDismissedUpdate(notice.dataset.dashUpdate);
   notice.hidden = true;
   const pageHeading = document.querySelector('h1');
   pageHeading.tabIndex = -1;
   pageHeading.focus();
}

/** The page's replaceable parts as the server sent them, by key. */
function readParts(root) {
   return new Map(
      Array.from(root.querySelectorAll('[data-live]'), (part) => [
         part.dataset.live,
         part,
      ]),
   );
}

function showState(controls, kind, text) {
   controls.live.dataset.dashLive = kind;
   controls.state.textContent = text;
}

/**
 * Describes the focused element when it is inside one of the parts about to be replaced.
 * Links have no id, so they are matched by their target, and anything else by its
 * position among the part's controls.
 */
function readFocus(parts) {
   const focused = document.activeElement;
   const part = parts.find((each) => each.contains(focused));
   if (!part) {
      return;
   }
   return {
      key: part.dataset.live,
      id: focused.id,
      href: focused.getAttribute('href'),
      index: [...part.querySelectorAll(FOCUSABLE)].indexOf(focused),
   };
}

/**
 * Finds what takes focus in a new part. When the focused element is gone, such as a
 * finding that was dismissed, its section heading takes focus instead of the page body,
 * so keyboard and screen reader users keep their place.
 */
function findFocusTarget(part, focus) {
   const controls = [...part.querySelectorAll(FOCUSABLE)];
   let match = controls[focus.index];
   if (focus.id !== '') {
      match = part.querySelector(`#${CSS.escape(focus.id)}`);
   } else if (focus.href !== null) {
      match = controls.find((control) => control.getAttribute('href') === focus.href);
   }
   const target = match ?? part.querySelector('h2') ?? document.querySelector('h1');
   if (!target.matches(FOCUSABLE)) {
      target.tabIndex = -1;
   }
   return target;
}

/** The sideways scroll positions of the tables inside the given parts. */
function readScrollPositions(parts) {
   return parts
      .flatMap((part) => [...part.querySelectorAll('.dash-tableWrap')])
      .filter((region) => region.scrollLeft > 0)
      .map((region) => ({ id: region.id, left: region.scrollLeft }));
}

/**
 * Replaces each part whose markup differs from what the server sent last time. The new
 * parts are finished before they are inserted, and scroll positions are read before any
 * write, so an update costs one layout instead of one per part.
 */
function showPage(next, served) {
   const current = readParts(document);
   const changed = [...readParts(next)].filter(
      ([key, part]) => current.has(key) && served.get(key) !== part.outerHTML,
   );
   if (changed.length === 0) {
      return;
   }
   const replaced = changed.map(([key]) => current.get(key));
   const focus = readFocus(replaced);
   const scrolled = readScrollPositions(replaced);
   const replacements = new Map(
      changed.map(([key, part]) => {
         served.set(key, part.outerHTML);
         const replacement = document.importNode(part, true);
         hideDismissedUpdate(replacement);
         showLocalTimes(replacement);
         return [key, replacement];
      }),
   );
   const focusTarget = focus && findFocusTarget(replacements.get(focus.key), focus);
   for (const [key, replacement] of replacements) {
      current.get(key).replaceWith(replacement);
   }
   for (const { id, left } of scrolled) {
      const region = document.querySelector(`#${CSS.escape(id)}`);
      if (region) {
         region.scrollLeft = left;
      }
   }
   focusTarget?.focus({ preventScroll: true });
}

/** The sentence to announce when the audit changed phase or a unit needs a person. */
function readPhaseChange(next) {
   const main = document.querySelector('main');
   const announcement = next.querySelector('main')?.dataset.dashAnnouncement ?? '';
   if (announcement === main.dataset.dashAnnouncement) {
      return '';
   }
   main.dataset.dashAnnouncement = announcement;
   return announcement;
}

/**
 * Speaks only changes a reader must act on, once each: the phase, units that need a
 * person, and a lost or restored connection. Routine updates stay silent.
 */
function announce(controls, sentences) {
   const text = sentences.filter((sentence) => sentence !== '').join(' ');
   if (text !== '') {
      controls.announcer.textContent = text;
   }
}

/** Fetches the page again. Returns nothing when the server cannot be reached. */
async function fetchPage() {
   try {
      const response = await fetch(location.href, { cache: 'no-store' });
      if (!response.ok) {
         return;
      }
      return new DOMParser().parseFromString(await response.text(), 'text/html');
   } catch {
      // A stopped server rejects the request. The caller reports the lost connection.
   }
}

function start(controls) {
   const served = new Map(
      Array.from(readParts(document), ([key, part]) => [key, part.outerHTML]),
   );
   let timer = 0;
   let isPaused = false;
   let isUpdating = false;
   let isConnected = true;

   /** Runs one update at a time, and drops a result that arrives after a pause. */
   async function update() {
      if (isUpdating) {
         return;
      }
      isUpdating = true;
      const next = await fetchPage();
      isUpdating = false;
      if (isPaused) {
         return;
      }
      if (next) {
         showPage(next, served);
         announce(controls, [
            isConnected ? '' : CONNECTION_RESTORED,
            readPhaseChange(next),
         ]);
         isConnected = true;
         document.title = next.title;
         showState(controls, 'on', `Live. Updated ${clock.format(new Date())}`);
      } else {
         announce(controls, [isConnected ? CONNECTION_LOST : '']);
         isConnected = false;
         showState(controls, 'lost', CONNECTION_LOST);
      }
      timer = setTimeout(update, controls.seconds * MS_PER_SECOND);
   }

   controls.button.addEventListener('click', async () => {
      isPaused = !isPaused;
      clearTimeout(timer);
      controls.button.textContent = isPaused ? 'Resume updates' : 'Pause updates';
      if (isPaused) {
         showState(controls, 'paused', `Paused at ${clock.format(new Date())}`);
         return;
      }
      await update();
   });
   controls.button.hidden = false;
   document.addEventListener('click', dismissUpdate);
   hideDismissedUpdate(document);
   showLocalTimes(document);
   showState(controls, 'on', `Live. Updated ${clock.format(new Date())}`);
   timer = setTimeout(update, controls.seconds * MS_PER_SECOND);
}

const controls = findControls();
if (controls) {
   start(controls);
}
