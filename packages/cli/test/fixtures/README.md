# Test fixtures

Pages the CLI and API tests run against. `createTestServer()` in
`src/testing/fixtures.ts` serves this directory, and `readFixture(name)` reads one file
for `screenReader({ html })`.

Two ways to load a fixture, and the difference matters:

- `screenReader({ url })` and `a1 sr start <url>` render through headless Chromium, which
  runs page scripts and reads the tree a real browser builds. Every fixture below is tested
  this way, the static ones included.
- `screenReader({ html })` renders through jsdom, which does **not** run page scripts. It
  needs no browser and finishes in milliseconds. One case in
  `src/vitest/screen-reader-structure.test.ts` reads `heading-outline.html` both ways and
  compares the phrases, so a difference between the engines fails a test.

## Static pages

| File                       | What it is for                                                                                                                                                                                                                                                                                                                                                       |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `basic-page.html`          | Headings, a landmark, and an iframe.                                                                                                                                                                                                                                                                                                                                 |
| `structure.html`           | One of every structural element: headings, links, landmarks, a table with headers, a list, a form.                                                                                                                                                                                                                                                                   |
| `auth-login.html`          | A labeled sign-in form.                                                                                                                                                                                                                                                                                                                                              |
| `button-name-failure.html` | One button with no accessible name.                                                                                                                                                                                                                                                                                                                                  |
| `contrast-failure.html`    | Text that fails contrast at AA.                                                                                                                                                                                                                                                                                                                                      |
| `focus-obscured.html`      | An overlay that covers part of a focused button.                                                                                                                                                                                                                                                                                                                     |
| `heading-outline.html`     | An outline that skips from `h1` to `h3`, an empty heading, and a second `h1`. Fails `heading-order` and `empty-heading`, both of which axe only runs when you name them.                                                                                                                                                                                             |
| `landmark-maze.html`       | Two `main` elements, two unlabeled `nav` elements, a named and an unnamed `section`, and a paragraph outside every landmark. Fails `landmark-no-duplicate-main`, `landmark-unique`, and `region`.                                                                                                                                                                    |
| `aria-widgets.html`        | Each widget twice, once broken and once correct: an icon-only button, a `div` with `role="button"` and no `tabindex`, a `role="checkbox"` with no `aria-checked`, a toggle whose `aria-pressed` never changes, tabs with no `aria-selected`, a disclosure button whose `aria-controls` is an empty string, and an `aria-labelledby` pointing at an id that does not exist. Fails `button-name`, `aria-required-attr`, and `label`. |
| `form-errors.html`         | A field labeled only by a placeholder, an unlabeled `select`, radios with no legend, error text that is not linked to a field, and one field with `aria-describedby` and `aria-invalid` done right. Fails `select-name`. axe's `label` rule **passes** the placeholder-only field, which is the point of it.                                                         |
| `link-navigation.html`     | One link to `basic-page.html`, for following a link into a new document. |
| `title-missing.html`       | A page with no `title` that links to `title-present.html`. |
| `title-present.html`       | The same layout with a `title`, linking back to `title-missing.html`. |
| `strict-csp.html`          | A page whose Content Security Policy blocks every script, for checking that the reader still attaches. |
| `tall-page.html`           | Twenty bands of 1000 px, each a different color: 20,000 px in all, taller than the 16,384 px Chromium draws in one piece. A full-page capture has to show every band once. |
| `entry-animation.html`     | Text that fades in over 1.5 seconds and has full contrast once it has, beside a spinner that never stops. A scan has to wait for the fade and must not wait for the spinner. |

## Pages that need their scripts

| File                   | What it is for                                                                                                                                                                                                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dialog.html`          | A dialog that moves focus in, returns it on close, and closes on Escape.                                                                                                                                                                                                                                |
| `status-message.html`  | A form that writes its confirmation to a `role="status"` region.                                                                                                                                                                                                                                        |
| `live-regions.html`    | The same message written three ways: to `role="status"` after a 250 ms delay, to `role="alert"` during the click, and to a `div` with no role. Only the third announces nothing, and the timing difference decides whether `sr wait --for` or `sr expect --since` is the right check.                   |
| `modal-untrapped.html` | Two dialogs from one page. The first is a `div` with `role="dialog"` that opens without moving focus and has no accessible name. The second is a native `dialog` opened with `showModal()`. Loading it with `#rename` opens the first one, so a scan can reach markup that is otherwise never rendered. |
| `delayed-navigation.html` | A button that goes to `basic-page.html` 250 ms after the click, so the click returns before the navigation starts. |
| `client-router.html`   | A link the page handles itself, the way a client-side router does: it fetches `basic-page.html` and swaps that page's body into the same document. Activation has to wait for the swap. |
| `sparse-controls.html` | Four buttons with sixty paragraphs before each one. On the simulated reader, one jump to the next control walks sixty items, so a list of controls takes far longer than one step per control. |

## APG examples

Copies of ARIA Authoring Practices Guide examples, used as known-good pages. A finding
against one of these is a false positive in a11ied rather than a bug in the page, which is
what `src/testing/apg-fixtures.test.ts` holds them to. No script refreshes them: to pick up
an upstream change, copy the example again from `w3c/aria-practices` and remove the two
things described below.

They keep the upstream directory depth, so each example's own `css/` and `js/` paths resolve
unchanged. Two things are removed from each page's head: the stylesheet hosted on w3.org, so
the tests need no network, and the four APG site scripts, which run the guide's own
documentation chrome rather than the widget. The disclosure example also has no
"Assistive Technology Support" frame, which loads from aria-at.w3.org: when that site does
not answer, the page never finishes loading. `shared/css/core.css` is vendored because the
widget's rendering depends on it.

| File | What it is for |
| --- | --- |
| `apg/patterns/combobox/examples/combobox-select-only.html` | A correct select-only combobox. Two keyboard tables, so `pattern check` has a second one to name as unprobed. Needs its scripts. |
| `apg/patterns/disclosure/examples/disclosure-faq.html` | A correct set of disclosure buttons. One keyboard table, and two buttons with no id, which is what a focus comparison has to tell apart. Needs its scripts. |
| `apg/patterns/landmarks/examples/banner.html` | A landmark example the APG documents with prose and no tables at all. Static. |

An APG example page wraps its widget in the guide's own documentation, and that wrapper has
small navigation links and AAA contrast shortfalls of its own. Scan the widget, not the page:
the tests pass `--selector '#ex1'`.

## The console app

`app/console.html` is a small client-side-routed support console, the fixture the end to
end tests drive. `app/console.js` has its routing and `app/app.css` its styling.

Routing happens inside the page, so `activate` on a link changes the view without tearing
down the browsing context. Activating something that triggers a real navigation instead
rejects with `Execution context was destroyed`.

Sign in with `dana@northwind.test` and `correct horse`. Every other password is refused.

Views and what each one is built to show:

- `#/signin`: a rejected password writes to a plain paragraph, so the reader announces
  nothing and the visitor hears no reason for the refusal.
- `#/queue`: a search form, a priority filter, and a ticket table. Applying a filter
  rewrites the result count in a plain paragraph, which announces nothing.
- `#/ticket/:id`: a reply form whose confirmation goes to a `role="status"` region, which
  does announce, and an escalate dialog that opens without moving focus into it.
- `#/settings`: a profile form that moves focus to the field it rejected, links the error
  with `aria-describedby`, and sets `aria-invalid`. This one is correct throughout.

A signed-out visitor asking for any view lands on `#/signin`.

Loading the page as `console.html?announce=on` turns on the route announcement the default
build leaves out: focus moves to the new view's heading and a `role="status"` region names
it. Tests assert both settings against each other.
