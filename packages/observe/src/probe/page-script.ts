// Browser-side scripts. They run inside the audited page, so they are plain strings.

/** Reads structure, names, media, and animation facts from the loaded page. */
export const PAGE_FACTS_SCRIPT = [
   '(() => {',
   String.raw`      const text = (e) => (e.textContent || '').replace(/\s+/g, ' ').trim();`,
   "      const visible = (e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };",
   "      const accName = (e) => e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby') && [...e.getAttribute('aria-labelledby').split(' ')].map((i) => (document.getElementById(i)?.textContent || '').trim()).join(' ')) || text(e) || e.getAttribute('title') || e.querySelector('img[alt]')?.getAttribute('alt') || e.querySelector('svg title')?.textContent || '';",
   "      const interactive = [...document.querySelectorAll('a[href],button,input,select,textarea,summary,[role=button],[role=link],[tabindex]')].filter(visible);",
   '      return {',
   '         title: document.title,',
   '         lang: document.documentElement.lang,',
   "         headings: [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(visible).map((h) => ({ level: Number(h.tagName[1]), text: text(h) })),",
   "         landmarks: { main: document.querySelectorAll('main,[role=main]').length, nav: document.querySelectorAll('nav,[role=navigation]').length, header: document.querySelectorAll('header,[role=banner]').length, footer: document.querySelectorAll('footer,[role=contentinfo]').length },",
   "         images: [...document.images].filter(visible).map((i) => ({ src: i.currentSrc || i.src, alt: i.getAttribute('alt'), inLink: !!i.closest('a'), width: i.naturalWidth })),",
   "         svgImgs: [...document.querySelectorAll('svg')].filter(visible).map((s) => ({ hidden: s.getAttribute('aria-hidden') === 'true', label: s.getAttribute('aria-label') || s.querySelector('title')?.textContent || null, inInteractive: !!s.closest('a,button') })),",
   "         links: [...document.querySelectorAll('a[href]')].filter(visible).map((a) => ({ name: accName(a).trim(), href: a.getAttribute('href'), text: text(a) })),",
   "         unnamedButtons: [...document.querySelectorAll('button,[role=button]')].filter(visible).filter((b) => !accName(b).trim()).map((b) => b.outerHTML.slice(0, 120)),",
   "         controls: [...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(visible).map((c) => ({ tag: c.tagName, type: c.type, name: c.name, label: (c.labels && c.labels[0] ? text(c.labels[0]) : '') || c.getAttribute('aria-label') || '', placeholder: c.placeholder, autocomplete: c.getAttribute('autocomplete'), required: c.required || c.getAttribute('aria-required') === 'true' })),",
   '         forms: document.forms.length,',
   "         hiddenControls: [...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter((c) => !visible(c)).length,",
   "         media: { video: document.querySelectorAll('video').length, audio: document.querySelectorAll('audio').length, embeds: [...document.querySelectorAll('iframe,embed,object')].map((e) => e.src || e.data || '').filter(Boolean), autoplay: document.querySelectorAll('video[autoplay],audio[autoplay]').length, canvas: document.querySelectorAll('canvas').length },",
   "         metaRefresh: !!document.querySelector('meta[http-equiv=refresh]'),",
   "         marquee: document.querySelectorAll('marquee,blink').length,",
   "         titleAttrs: document.querySelectorAll('[title]').length,",
   "         sliders: [...document.querySelectorAll('[role=slider],input[type=range],[class*=compare],[class*=before-after],[class*=slider],[class*=swiper],[class*=carousel]')].filter(visible).map((e) => e.tagName + '.' + String(e.className).slice(0, 60)),",
   "         liveRegions: document.querySelectorAll('[role=status],[role=alert],[aria-live]').length,",
   "         pointerCursorNonInteractive: [...document.querySelectorAll('div,span,li,img,p')].filter(visible).filter((e) => getComputedStyle(e).cursor === 'pointer' && !e.closest('a,button,[role=button],[tabindex]')).slice(0, 5).map((e) => e.outerHTML.slice(0, 100)),",
   "         runningAnimations: document.getAnimations().filter((a) => a.playState === 'running').map((a) => ({ name: a.animationName || a.constructor.name, dur: a.effect.getTiming().duration, iter: a.effect.getTiming().iterations })).slice(0, 200),",
   '         bodyText: document.body.innerText.slice(0, 20000),',
   "         navLinks: [...document.querySelectorAll('nav a[href]')].map((a) => text(a) + '>' + a.getAttribute('href')),",
   '         helpLinks: [...document.querySelectorAll(\'a[href^="tel:"],a[href^="mailto:"],a[href*=contact],[class*=chat],chat-widget\')].filter(visible).map((a) => ({ txt: text(a) || a.tagName, top: Math.round(a.getBoundingClientRect().top + scrollY), left: Math.round(a.getBoundingClientRect().left) })),',
   '         interactiveCount: interactive.length,',
   '      };',
   '',
   '})()',
].join('\n');

/** Lists targets under 24px and whether another target sits inside their 24px circle. */
export const SMALL_TARGETS_SCRIPT = [
   '(() => {',
   "      const els = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button]')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; });",
   '      const boxes = els.map((e) => ({ e, b: e.getBoundingClientRect() }));',
   "      const inlineInText = (e) => getComputedStyle(e).display === 'inline' && e.closest('p,li,span,td');",
   '      const out = [];',
   '      for (const { e, b } of boxes) {',
   '         if (b.width >= 24 && b.height >= 24) { continue; }',
   '         if (inlineInText(e)) { continue; }',
   '         const cx = b.left + b.width / 2, cy = b.top + b.height / 2;',
   '         const crowded = boxes.some(({ e: o, b: ob }) => o !== e && !o.contains(e) && !e.contains(o) && Math.max(ob.left - cx, 0, cx - ob.right) ** 2 + Math.max(ob.top - cy, 0, cy - ob.bottom) ** 2 < 144);',
   '         out.push({ html: e.outerHTML.slice(0, 100), width: Math.round(b.width), height: Math.round(b.height), crowded });',
   '      }',
   '      return out;',
   '',
   '})()',
].join('\n');

/** Describes the element that currently holds keyboard focus. */
export const TAB_STOP_SCRIPT = [
   '(() => {',
   '         let e = document.activeElement;',
   '         while (e && e.shadowRoot && e.shadowRoot.activeElement) { e = e.shadowRoot.activeElement; }',
   '         if (!e || e === document.body) { return null; }',
   '         const cs = getComputedStyle(e), b = e.getBoundingClientRect();',
   '         const cx = Math.min(Math.max(b.left + b.width / 2, 0), innerWidth - 1), cy = Math.min(Math.max(b.top + b.height / 2, 0), innerHeight - 1);',
   '         let top = document.elementFromPoint(cx, cy);',
   '         for (let inner = top && top.shadowRoot && top.shadowRoot.elementFromPoint(cx, cy); inner && inner !== top; inner = top.shadowRoot && top.shadowRoot.elementFromPoint(cx, cy)) { top = inner; }',
   "         const parentIndicator = (() => { for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if ((c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0) || c.boxShadow !== 'none') { return true; } } return false; })();",
   "         return { tag: e.tagName, label: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40), outline: (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || parentIndicator, shadow: cs.boxShadow !== 'none' || parentIndicator, bg: cs.backgroundColor, color: cs.color, deco: cs.textDecorationLine, border: cs.borderTopColor + cs.borderTopWidth, top: Math.round(b.top + scrollY), left: Math.round(b.left), inView: b.bottom > 0 && b.top < innerHeight, obscured: !!top && top !== e && !e.contains(top) && !top.contains(e), hiddenFocus: (() => { for (let n = e; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if (n.clientHeight === 0 && c.overflow === 'hidden' && n.scrollHeight > 0) { return true; } } return false; })(), id: e.tagName + ':' + (e.id || (e.textContent || '').trim().slice(0, 20)) };",
   '',
   '})()',
].join('\n');

/** Counts media playback, audio contexts, and motion listeners before page scripts run. */
export const INSTRUMENT_SCRIPT = [
   '(() => {',
   'window.__a11 = { mediaPlays: 0, audioContexts: 0, motionListeners: [] };',
   'const play = HTMLMediaElement.prototype.play;',
   'HTMLMediaElement.prototype.play = function (...args) { window.__a11.mediaPlays += 1; return play.apply(this, args); };',
   "for (const name of ['AudioContext', 'webkitAudioContext']) {",
   '   const Orig = window[name];',
   '   if (Orig) { window[name] = function (...args) { window.__a11.audioContexts += 1; return new Orig(...args); }; }',
   '}',
   'const add = EventTarget.prototype.addEventListener;',
   'EventTarget.prototype.addEventListener = function (type, ...rest) { if (/^device(motion|orientation)$/.test(type)) { window.__a11.motionListeners.push(type); } return add.call(this, type, ...rest); };',
   '})()',
].join('\n');
