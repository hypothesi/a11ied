# Accessibility audit: Northwind team settings (a11ied practice page)

* Target: https://hypothesi.github.io/a11ied/demo/team/
* Standard: WCAG 2.2 Level AA (55 success criteria in scope)
* Scope: 1 page or state of https://hypothesi.github.io/a11ied/demo/team/
* Report date: 2026-12-25
* Status: Final

## Contents

* [Summary](#summary)
* [What to fix first](#what-to-fix-first)
* [Findings](#findings)
  * Critical (1)
    * [F1: Icon buttons in the member table have no accessible name](#F1)
  * Serious (6)
    * [F2: Light gray text in the member table is too faint to read](#F2)
    * [F5: Status filter chips do not say which one is selected](#F5)
    * [F7: "Invitation sent" confirmation is not announced to screen readers](#F7)
    * [F9: Status filter chips cannot be used with a keyboard](#F9)
    * [F10: "Invite member" dialog does not take, keep, or return keyboard focus](#F10)
    * [F13: Dialog buttons are cut off at 400 percent zoom](#F13)
  * Moderate (4)
    * [F6: "Invite member" dialog has no accessible name](#F6)
    * [F11: Text field and select borders are too faint](#F11)
    * [F12: Page scrolls sideways at 320 px wide](#F12)
    * [F14: "Filter members" field has no visible label](#F14)
  * Minor (3)
    * [F4: Member photos have no alt attribute](#F4)
    * [F8: "Members" heading skips from level 1 to level 3](#F8)
    * [F15: Required "Email address" field is not marked as required](#F15)
* [Results by success criterion](#results-by-success-criterion)
* [Limits and undecided checks](#limits-and-undecided-checks)
* [Scope and method](#scope-and-method)

## Summary

Northwind team settings (a11ied practice page) does not meet WCAG 2.2 Level AA. 11 success criteria fail, described in 14 findings.

| Findings | Critical | Serious | Moderate | Minor |
| --- | --- | --- | --- | --- |
| 14 | 1 | 6 | 4 | 3 |

| Criteria | Fail | Pass | Not applicable | Not verified | Not evaluated | Not finished |
| --- | --- | --- | --- | --- | --- | --- |
| 55 | 11 | 20 | 20 | 0 | 4 | 0 |

## What to fix first

| ID | Issue | Severity | WCAG | Affected |
| --- | --- | --- | --- | --- |
| [F1](#F1) | Icon buttons in the member table have no accessible name | Critical | 4.1.2 Name, Role, Value | 1 |
| [F2](#F2) | Light gray text in the member table is too faint to read | Serious | 1.4.3 Contrast (Minimum) | 1 |
| [F5](#F5) | Status filter chips do not say which one is selected | Serious | 4.1.2 Name, Role, Value, also 1.3.1 | 1 |
| [F7](#F7) | "Invitation sent" confirmation is not announced to screen readers | Serious | 4.1.3 Status Messages | 1 |
| [F9](#F9) | Status filter chips cannot be used with a keyboard | Serious | 2.1.1 Keyboard | 1 |
| [F10](#F10) | "Invite member" dialog does not take, keep, or return keyboard focus | Serious | 2.4.3 Focus Order, also 2.4.11 | 1 |
| [F13](#F13) | Dialog buttons are cut off at 400 percent zoom | Serious | 1.4.10 Reflow | 1 |
| [F6](#F6) | "Invite member" dialog has no accessible name | Moderate | 4.1.2 Name, Role, Value | 1 |
| [F11](#F11) | Text field and select borders are too faint | Moderate | 1.4.11 Non-text Contrast | 1 |
| [F12](#F12) | Page scrolls sideways at 320 px wide | Moderate | 1.4.10 Reflow | 1 |
| [F14](#F14) | "Filter members" field has no visible label | Moderate | 3.3.2 Labels or Instructions | 1 |
| [F4](#F4) | Member photos have no alt attribute | Minor | 1.1.1 Non-text Content | 1 |
| [F8](#F8) | "Members" heading skips from level 1 to level 3 | Minor | 1.3.1 Info and Relationships | 1 |
| [F15](#F15) | Required "Email address" field is not marked as required | Minor | 3.3.2 Labels or Instructions | 1 |

## Findings

<a id="F1"></a>

### F1: Icon buttons in the member table have no accessible name

Critical | [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value) (Level A) | Found by automated scan

**Problem:** Each member row ends with a button that shows only a trash can icon. A screen reader announces each one as "button" with no name, three times, so its user cannot tell what the buttons do or which member each one acts on. The button (button.icon-button) contains only an svg with no text, no aria-label, and no title, and Chrome exposes the svg as an unnamed image inside the button.

**Why it fails:**

* 4.1.2 Name, Role, Value: 4.1.2 requires every control to have a name that assistive technology can read. These three buttons contain only an unlabelled svg icon, so their accessible name is empty.

**Impact:** Screen reader users cannot tell what these buttons do, and speech recognition users cannot activate them by name. Removing a member is not possible for them without guessing.

**Fix:** Give each button a name that includes the member, for example aria-label="Remove Dana Whitfield", and add aria-hidden="true" to the svg inside it.

**Where:**

* https://hypothesi.github.io/a11ied/demo/team/: `tr[data-status="active"][data-member-row=""]:nth-child(1) > td:nth-child(5) > .icon-button[type="button"], tr[data-status="active"][data-member-row=""]:nth-child(2) > td:nth-child(5) > .icon-button[type="button"], tr[data-status="pending"] > td:nth-child(5) > .icon-button[type="button"]` (3 elements) Evidence: [4.1.2-axe-button-name-button.png](<evidence/scan/P1/4.1.2-axe-button-name-button.png>)

<a id="F2"></a>

### F2: Light gray text in the member table is too faint to read

Serious | [1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum) (Level AA) | Found by automated scan

**Problem:** The "Last active" values ("2 hours ago", "3 days ago", "Invited May 4") are 13px light gray text, #a2aab5 on white, a contrast of 2.35:1. The "Pending" status label uses the same gray, 12px bold on #f4f6f8, at 2.17:1. Both use the --ink-faint color; the other text in the table is 8:1 or higher.

**Why it fails:**

* 1.4.3 Contrast (Minimum): 1.4.3 requires text smaller than 18pt, or 14pt bold, to have a contrast of at least 4.5:1. The "Last active" text is 2.35:1 and the "Pending" label is 2.17:1.

**Impact:** People with low vision, and anyone on a dim screen or in bright light, cannot read when a member was last active or that an invitation is still pending.

**Fix:** Use the existing muted ink color #414b59 (8.8:1 on white) for .faint. Give .pill--pending a text color of at least 4.5:1 on its background, such as the #6b4708 on #fdf0d5 pair (7.4:1) that the stylesheet already defines as .pill--pending-readable.

**Where:**

* https://hypothesi.github.io/a11ied/demo/team/: `tr[data-status="active"][data-member-row=""]:nth-child(1) > .faint, tr[data-status="active"][data-member-row=""]:nth-child(2) > .faint, tr[data-status="pending"] > .faint` (3 elements) Evidence: [1.4.3-axe-color-contrast-td.png](<evidence/scan/P1/1.4.3-axe-color-contrast-td.png>)
* https://hypothesi.github.io/a11ied/demo/team/: `.pill--pending` (1 element) Evidence: [1.4.3-axe-color-contrast-span.png](<evidence/scan/P1/1.4.3-axe-color-contrast-span.png>)

<a id="F5"></a>

### F5: Status filter chips do not say which one is selected

Serious | [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value) (Level A) | Found by an auditing agent

**Problem:** A screen reader user hears "button, All", "button, Active", "button, Pending" and nothing else, before and after choosing one. Sighted users see the selected chip as white text on a dark fill (#ffffff on #16202e), while the others are white with gray text. Activating "Pending" moved the chip--on class to that chip and left 1 of 3 rows in the table, but no attribute on any chip changed.

**Why it fails:**

* 4.1.2 Name, Role, Value: 4.1.2 requires that a control's state can be read by assistive technology and that changes to it are reported. The chips are div elements with role="button" and no aria-pressed attribute, so the selected state exists only as a CSS class.
* 1.3.1 Info and Relationships: 1.3.1 requires information shown through presentation to also be available in code or text. Which filter is selected is shown only by the dark fill of the chip; nothing in the markup or text says it.

**Impact:** Screen reader users cannot tell which status filter is applied, so they cannot tell whether the table shows all members or a subset.

**Fix:** Make each chip a \<button type="button"\> and set aria-pressed="true" on the selected chip and aria-pressed="false" on the others, updating the values when the selection changes. Wrap the three chips in an element with role="group" and aria-label="Filter by status".

**Where:**

* https://hypothesi.github.io/a11ied/demo/team/: `Members toolbar > "All", "Active", "Pending" chips (div.chip[role="button"])` (Chrome's accessibility tree lists the three chips as role button with no pressed, selected, or current state. The simulated screen reader phrase for the activated chip was "button, Pending" both before and after activation.) Evidence: [my3d51r9-finding-1.png](<evidence/P1.semantics/my3d51r9-finding-1.png>)

<a id="F7"></a>

### F7: "Invitation sent" confirmation is not announced to screen readers

Serious | [4.1.3 Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages) (Level AA) | Found by an auditing agent

**Problem:** After "Send invitation" is activated, the dialog closes and a green message "Invitation sent to sam@northwind.test." appears above the Members card. A screen reader says nothing at that moment: the simulated reader recorded 0 phrases after the button was activated. The message is a plain paragraph inserted by script, and the page contains no live region.

**Why it fails:**

* 4.1.3 Status Messages: 4.1.3 requires a status message to be exposed through a role or property so that assistive technology can announce it without moving focus to it. The confirmation is a \<p class="banner"\> with no role="status" and no aria-live, placed in a container that has neither.

**Impact:** Screen reader users are not told whether the invitation was sent. They have to search the page for a result, and may send the same invitation again.

**Fix:** Add role="status" to the empty container that is already in the page (div\[data-banner-slot\]) and write the message text into it, so the change is announced. Keep the container in the page from load; a live region added at the same time as its text is often not announced.

**Where:**

* https://hypothesi.github.io/a11ied/demo/team/: `Confirmation message above the Members card (div[data-banner-slot] > p.banner)` (Related observation: the table caption stays "3 members in this workspace" while a filter hides rows, and a filter that matches nothing shows an empty table with no message. No status text is shown to anyone in that case, so 4.1.3 is not the criterion at issue there.) Evidence: [my3d51r9-finding-3.png](<evidence/P1.semantics/my3d51r9-finding-3.png>)

<a id="F9"></a>

### F9: Status filter chips cannot be used with a keyboard

Serious | [2.1.1 Keyboard](https://www.w3.org/WAI/WCAG22/Understanding/keyboard) (Level A) | Found by an auditing agent

**Problem:** Pressing Tab from the "Filter members" field moves focus straight to the "Invite member" button and skips the "All", "Active", and "Pending" chips. The chips are div elements with role="button" but no tabindex, so they never receive focus, and Enter and Space do nothing on them. A mouse click on "Pending" filters the table from 3 rows to 1.

**Why it fails:**

* 2.1.1 Keyboard: 2.1.1 requires every function to work from a keyboard. Filtering the table by status works only with a pointer: the chips are div elements with a click handler, no tabindex, and no key handler.

**Impact:** People who use a keyboard, switch device, or speech recognition that relies on focusable controls cannot filter the member list by status. Typing a status word in the "Filter members" field is the only workaround, and nothing on the page says so.

**Fix:** Replace each \<div class="chip" role="button"\> with \<button type="button" class="chip"\>. A native button is focusable and responds to Enter and Space without extra script; the existing click handler keeps working.

**Where:**

* https://hypothesi.github.io/a11ied/demo/team/: `Members toolbar > "All", "Active", "Pending" chips (div.chip[role="button"])` (Tab order measured on the page: General, Billing, Team, Filter members, Invite member, 3 icon buttons, 3 footer links. Each chip reports tabIndex -1 and no tabindex attribute.) Evidence: [my3d93t8-finding-1.png](<evidence/P1.keyboard/my3d93t8-finding-1.png>)

<a id="F10"></a>

### F10: "Invite member" dialog does not take, keep, or return keyboard focus

Serious | [2.4.3 Focus Order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order) (Level A) | Found by an auditing agent

**Problem:** After a keyboard user activates "Invite member", the dialog appears but focus stays on the button behind it, so a screen reader announces nothing. The user must press Tab 4 times, through the 3 icon buttons in the dimmed table, to reach the "Email address" field; Tab after "Send invitation" moves to the footer links behind the dialog. Escape does not close the dialog, and after "Cancel" or a sent invitation no element has focus, so the next Tab lands on the footer link "a11ied" instead of the "Invite member" button. The dialog is a div with role="dialog" and aria-modal="true" that is shown by removing a hidden attribute; no script moves focus and the page behind it is not made inert.

**Why it fails:**

* 2.4.3 Focus Order: 2.4.3 requires focus to move in an order that keeps the page usable. When the dialog opens, focus stays on the button behind it, the next Tab stops are 3 buttons in the covered table, Tab leaves the open dialog for the covered footer links, and closing the dialog leaves no element focused.
* 2.4.11 Focus Not Obscured (Minimum): 2.4.11 requires a focused control to be at least partly visible. At a 320 px wide viewport, focus stays on the "Invite member" button after the dialog opens, and the white dialog box covers that button completely.

**Impact:** Keyboard users have to find the dialog by tabbing through hidden-looking background controls and can act on the page behind it by mistake. Screen reader users are not told that a dialog opened, and they lose their place when it closes.

**Fix:** Use a native \<dialog\> element opened with showModal(); the page script already calls showModal() and close() when the element is a dialog. That moves focus into the dialog, keeps Tab inside it, makes the rest of the page inert, closes on Escape, and returns focus to the "Invite member" button on close. If the div is kept, add script that does each of those five things.

**Where:**

* https://hypothesi.github.io/a11ied/demo/team/: `"Invite member" dialog (div.modal[role="dialog"]) and its trigger (button[data-open-invite])` (Measured at 1280x900 with the dialog open: Tab order is icon button, icon button, icon button, Email address, Role, Cancel, Send invitation, then the footer links a11ied, practice on a broken page, the fixed version, then the top navigation. At 320x800 the dialog box spans x 24 to 296 and y 253 to 547; the focused "Invite member" button spans x 152 to 279 and y 383 to 424.) Evidence: [dialog-open-tab-goes-to-table-button-1280.png](<evidence/P1.keyboard/dialog-open-tab-goes-to-table-button-1280.png>), [dialog-open-focus-hidden-320.png](<evidence/P1.keyboard/dialog-open-focus-hidden-320.png>), [my3d93t8-finding-2.png](<evidence/P1.keyboard/my3d93t8-finding-2.png>)

<a id="F13"></a>

### F13: Dialog buttons are cut off at 400 percent zoom

Serious | [1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow) (Level AA) | Found by an auditing agent

**Problem:** With a 1280x1024 window zoomed to 400 percent, the "Invite member" dialog shows its title and both fields, but only the top 3 px of the "Cancel" and "Send invitation" buttons. Scrolling moves the page behind the dialog and not the dialog. The dialog sits in a position: fixed layer (div.backdrop) with no overflow scrolling; the dialog spans y 24 to 319 in a 256 px tall viewport and the buttons span y 253 to 294.

**Why it fails:**

* 1.4.10 Reflow: 1.4.10 requires that content at 400 percent zoom (320 by 256 CSS pixels) keeps all information and functions. The dialog is 295 px tall inside a fixed layer that does not scroll, so its two buttons are below the bottom of the viewport and cannot be brought into view.

**Impact:** People with low vision who zoom in, and people on short landscape screens, cannot see or click the buttons. A mouse or touch user cannot send the invitation or close the dialog, because Escape and a click outside it do nothing.

**Fix:** Let the dialog scroll when it is taller than the viewport: add overflow-y: auto to .backdrop, or give .modal max-height: calc(100dvh - 48px) and overflow-y: auto.

**Where:**

* https://hypothesi.github.io/a11ied/demo/team/: `"Invite member" dialog > "Cancel" and "Send invitation" (.modal-actions)` (At 320x256 CSS pixels: dialog top 24, bottom 319; buttons top 253, bottom 294; layer scroll height 319, client height 256, overflow visible. At 200 percent zoom (640x450) and at 320x800 the whole dialog fits. The first screenshot is the window as the user sees it. In the second screenshot the outline marks the edge of that window; the two buttons below the outline are off screen and are drawn only because the capture extends past the window.) Evidence: [dialog-400-percent-zoom-1280x1024.png](<evidence/P1.visual/dialog-400-percent-zoom-1280x1024.png>), [my3dp33q-finding-1.png](<evidence/P1.visual/my3dp33q-finding-1.png>)

<a id="F6"></a>

### F6: "Invite member" dialog has no accessible name

Moderate | [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value) (Level A) | Found by an auditing agent

**Problem:** The simulated screen reader announces the open dialog as "dialog, modal" with no name. The visible title "Invite member" is a heading inside the dialog, but the dialog element does not point to it. Chrome's accessibility tree shows the dialog with an empty name.

**Why it fails:**

* 4.1.2 Name, Role, Value: 4.1.2 requires every user interface component to have a name that assistive technology can read. The dialog (div role="dialog") has no aria-labelledby or aria-label, so its name is empty even though the heading "Invite member" (h2#invite-title) is inside it.

**Impact:** Screen reader users are told that a dialog is open but not what it is for until they read on to its heading.

**Fix:** Add aria-labelledby="invite-title" to the dialog element (div\[data-invite-dialog\]). The heading already has id="invite-title".

**Where:**

* https://hypothesi.github.io/a11ied/demo/team/: `"Invite member" dialog (div.modal[role="dialog"])` Evidence: [my3d51r9-finding-2.png](<evidence/P1.semantics/my3d51r9-finding-2.png>)

<a id="F11"></a>

### F11: Text field and select borders are too faint

Moderate | [1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast) (Level AA) | Found by an auditing agent

**Problem:** The "Email address" field in the "Invite member" dialog is an empty white box on a white dialog, and the only thing that shows where it is is a 1px light gray border. That border is #b7bec9 on #ffffff, a contrast of 1.87:1. The "Role" select and the "Filter members" field on the page use the same border.

**Why it fails:**

* 1.4.11 Non-text Contrast: 1.4.11 requires the visual boundary that identifies a control to have at least 3:1 contrast against what is next to it. The 1px border of these fields is #b7bec9 on a white field and a white surround, which is 1.87:1.

**Impact:** People with low vision or reduced contrast sensitivity may not see where the fields are, so they cannot tell where to click or type.

**Fix:** Change the border color of input\[type=search\], input\[type=email\], and select from #b7bec9 to a color with at least 3:1 against white, such as #767f8c (4.0:1) or the existing muted ink #414b59 (8.8:1).

**Where:**

* https://hypothesi.github.io/a11ied/demo/team/: `"Invite member" dialog > "Email address" (#invite-email) and "Role" (#invite-role); Members toolbar > "Filter members" (#member-filter)` (Border #b7bec9 against fill #ffffff: 1.87:1. Border against the area outside the field, #ffffff: 1.87:1. The "Cancel" button has the same border but is identified by its text label.) Evidence: [my3dd186-finding-1.png](<evidence/P1.visual/my3dd186-finding-1.png>)

<a id="F12"></a>

### F12: Page scrolls sideways at 320 px wide

Moderate | [1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow) (Level AA) | Found by an auditing agent

**Problem:** At a 320 px wide viewport the page is 568 px wide, so it scrolls sideways by 248 px as well as down. The member table is 543 px wide and sticks out of its card, which puts the "Status" and "Last active" columns and the row buttons off screen. The top navigation does not wrap: the "Team" link ends at 342 px, so it is cut off at the right edge.

**Why it fails:**

* 1.4.10 Reflow: 1.4.10 requires content to fit a 320 CSS pixel wide viewport without scrolling in two directions, except for parts such as data tables that need a two-dimensional layout. The table may scroll sideways, but here it makes the whole page 568 px wide, and the navigation bar, which is not a table, also runs past the right edge.

**Impact:** People who zoom to 400 percent or use a narrow phone have to scroll in two directions to read the member list, and the row buttons are out of view until they scroll right.

**Fix:** Put the table in a wrapper with overflow-x: auto, tabindex="0", role="region", and an aria-label, so only the table scrolls sideways; or stack each row as a block below about 600 px. Add flex-wrap: wrap to .topbar so the navigation links move to a second line.

**Where:**

* https://hypothesi.github.io/a11ied/demo/team/: `Members table (.card > table) and top navigation (.topbar nav)` (Measured at 320x800: document scroll width 568 px. Table left 25, right 568. Navigation right edge 342. Icon buttons at x 520 to 552.) Evidence: [my3dd186-finding-2.png](<evidence/P1.visual/my3dd186-finding-2.png>)

<a id="F14"></a>

### F14: "Filter members" field has no visible label

Moderate | [3.3.2 Labels or Instructions](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions) (Level A) | Found by an auditing agent

**Problem:** The search field above the member table shows the text "Filter members" inside it until the user types. After one character that text is gone, and nothing on the page says what the field is for. The input (#member-filter) has a placeholder attribute but no label element, aria-label, or aria-labelledby. Chrome takes the field's name from the placeholder; the simulated screen reader read it as "searchbox, placeholder Filter members", with no name.

**Why it fails:**

* 3.3.2 Labels or Instructions: 3.3.2 requires a label or instruction wherever the user has to enter something. The search field's only label is its placeholder, which is removed as soon as the user types, so a filled-in field has no label.

**Impact:** People with memory or attention difficulties, and anyone who returns to the field after typing, cannot check what it does. Some screen readers treat a placeholder as a hint, not a name, and announce the field as an unlabelled search box.

**Fix:** Add \<label for="member-filter"\>Filter members\</label\> before the input, in the same .field wrapper the dialog fields use, and remove the placeholder or keep it only as an example such as "Name or email".

**Where:**

* https://hypothesi.github.io/a11ied/demo/team/: `Members toolbar > "Filter members" search field (#member-filter)` Evidence: [my3dgexu-finding-1.png](<evidence/P1.forms/my3dgexu-finding-1.png>)

<a id="F4"></a>

### F4: Member photos have no alt attribute

Minor | [1.1.1 Non-text Content](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content) (Level A) | Found by automated scan

**Problem:** Each row starts with a round picture of the member's initials (for example "DW"), next to the member's name. The three img elements have no alt attribute at all, so a screen reader announces "image" with no name before each member, and some screen readers read part of the image address instead. The pictures repeat the name beside them, so they add nothing a listener needs.

**Why it fails:**

* 1.1.1 Non-text Content: 1.1.1 requires every image to have a text alternative, or to be marked so assistive technology ignores it when it is decoration. These three images have no alt attribute, so they are neither named nor hidden.

**Impact:** Screen reader users hear an unexplained image before every member name and cannot tell whether they are missing information.

**Fix:** Add alt="" to each avatar img in the Member column so screen readers skip it. The member's name is already in text next to it.

**Where:**

* https://hypothesi.github.io/a11ied/demo/team/: `tr[data-status="active"][data-member-row=""]:nth-child(1) > td:nth-child(1) > .member > img, tr[data-status="active"][data-member-row=""]:nth-child(2) > td:nth-child(1) > .member > img, tr[data-status="pending"] > td:nth-child(1) > .member > img` (3 elements) Evidence: [1.1.1-axe-image-alt-img.png](<evidence/scan/P1/1.1.1-axe-image-alt-img.png>)

<a id="F8"></a>

### F8: "Members" heading skips from level 1 to level 3

Minor | [1.3.1 Info and Relationships](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships) (Level A) | Found by an auditing agent

**Problem:** The screen reader's heading list is "Team, level 1" then "Members, level 3". A user who moves by heading level finds no level 2 headings and may think a section is missing or that "Members" belongs to a section they did not find. The heading is an h3 (h3.toolbar-heading), while the dialog title on the same page is an h2.

**Why it fails:**

* 1.3.1 Info and Relationships: 1.3.1 requires the structure shown visually to be the structure in the markup. Visually "Members" is the first section under the page title, but it is marked up as h3 directly after the h1 "Team", with no h2 between them.

**Impact:** Screen reader users who navigate by heading level get a wrong outline of the page.

**Fix:** Change \<h3 class="toolbar-heading"\> to \<h2 class="toolbar-heading"\>. The class already sets the font size, so the look does not change.

**Where:**

* https://hypothesi.github.io/a11ied/demo/team/: `Members card > "Members" heading (h3.toolbar-heading)` Evidence: [my3d51r9-finding-4.png](<evidence/P1.semantics/my3d51r9-finding-4.png>)

<a id="F15"></a>

### F15: Required "Email address" field is not marked as required

Minor | [3.3.2 Labels or Instructions](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions) (Level A) | Found by an auditing agent

**Problem:** In the "Invite member" dialog, a sighted user learns that "Email address" is required only after activating "Send invitation" with it empty, when the browser shows "Please fill out this field." The input has the required attribute, so screen readers announce "required", but the visible label is only the words "Email address".

**Why it fails:**

* 3.3.2 Labels or Instructions: 3.3.2 requires instructions where input is needed, which includes saying which fields must be filled in. "Email address" is required, but its label does not say so and no text or symbol marks it.

**Impact:** Sighted users, especially people with cognitive disabilities and people using screen magnification, get an avoidable error before they know the field is required.

**Fix:** Add the word "(required)" to the label text: \<label for="invite-email"\>Email address (required)\</label\>. If an asterisk is used instead, explain it in text at the top of the form.

**Where:**

* https://hypothesi.github.io/a11ied/demo/team/: `"Invite member" dialog > "Email address" label (label[for="invite-email"])` Evidence: [my3dgexu-finding-2.png](<evidence/P1.forms/my3dgexu-finding-2.png>)

## Results by success criterion

| Criterion | Level | Result | Findings |
| --- | --- | --- | --- |
| 1.1.1 Non-text Content | A | Fails | [F4](#F4) |
| 1.2.1 Audio-only and Video-only (Prerecorded) | A | Not applicable |  |
| 1.2.2 Captions (Prerecorded) | A | Not applicable |  |
| 1.2.3 Audio Description or Media Alternative (Prerecorded) | A | Not applicable |  |
| 1.2.4 Captions (Live) | AA | Not applicable |  |
| 1.2.5 Audio Description (Prerecorded) | AA | Not applicable |  |
| 1.3.1 Info and Relationships | A | Fails | [F5](#F5), [F8](#F8) |
| 1.3.2 Meaningful Sequence | A | Passes |  |
| 1.3.3 Sensory Characteristics | A | Not applicable |  |
| 1.3.4 Orientation | AA | Passes |  |
| 1.3.5 Identify Input Purpose | AA | Not applicable |  |
| 1.4.1 Use of Color | A | Passes |  |
| 1.4.2 Audio Control | A | Not applicable |  |
| 1.4.3 Contrast (Minimum) | AA | Fails | [F2](#F2) |
| 1.4.4 Resize Text | AA | Passes |  |
| 1.4.5 Images of Text | AA | Passes |  |
| 1.4.10 Reflow | AA | Fails | [F13](#F13), [F12](#F12) |
| 1.4.11 Non-text Contrast | AA | Fails | [F11](#F11) |
| 1.4.12 Text Spacing | AA | Passes |  |
| 1.4.13 Content on Hover or Focus | AA | Not applicable |  |
| 2.1.1 Keyboard | A | Fails | [F9](#F9) |
| 2.1.2 No Keyboard Trap | A | Passes |  |
| 2.1.4 Character Key Shortcuts | A | Not applicable |  |
| 2.2.1 Timing Adjustable | A | Not applicable |  |
| 2.2.2 Pause, Stop, Hide | A | Not applicable |  |
| 2.3.1 Three Flashes or Below Threshold | A | Not applicable |  |
| 2.4.1 Bypass Blocks | A | Passes |  |
| 2.4.2 Page Titled | A | Passes |  |
| 2.4.3 Focus Order | A | Fails | [F10](#F10) |
| 2.4.4 Link Purpose (In Context) | A | Passes |  |
| 2.4.5 Multiple Ways | AA | Not evaluated |  |
| 2.4.6 Headings and Labels | AA | Passes |  |
| 2.4.7 Focus Visible | AA | Passes |  |
| 2.4.11 Focus Not Obscured (Minimum) | AA | Fails | [F10](#F10) |
| 2.5.1 Pointer Gestures | A | Not applicable |  |
| 2.5.2 Pointer Cancellation | A | Passes |  |
| 2.5.3 Label in Name | A | Passes |  |
| 2.5.4 Motion Actuation | A | Not applicable |  |
| 2.5.7 Dragging Movements | AA | Not applicable |  |
| 2.5.8 Target Size (Minimum) | AA | Passes |  |
| 3.1.1 Language of Page | A | Passes |  |
| 3.1.2 Language of Parts | AA | Not applicable |  |
| 3.2.1 On Focus | A | Passes |  |
| 3.2.2 On Input | A | Passes |  |
| 3.2.3 Consistent Navigation | AA | Not evaluated |  |
| 3.2.4 Consistent Identification | AA | Not evaluated |  |
| 3.2.6 Consistent Help | A | Not evaluated |  |
| 3.3.1 Error Identification | A | Passes |  |
| 3.3.2 Labels or Instructions | A | Fails | [F14](#F14), [F15](#F15) |
| 3.3.3 Error Suggestion | AA | Passes |  |
| 3.3.4 Error Prevention (Legal, Financial, Data) | AA | Not applicable |  |
| 3.3.7 Redundant Entry | A | Not applicable |  |
| 3.3.8 Accessible Authentication (Minimum) | AA | Not applicable |  |
| 4.1.2 Name, Role, Value | A | Fails | [F1](#F1), [F5](#F5), [F6](#F6) |
| 4.1.3 Status Messages | AA | Fails | [F7](#F7) |

## Limits and undecided checks

The limits of the testing, and the checks that have no result. A check with no result is not a pass.

### Limits of the testing

Tools or access the audit did not have. Results for a criterion named here were decided without them.

* 4.1.2, All pages and screens: No real screen reader (VoiceOver, NVDA, or JAWS) was used. Screen reader results come from the simulated reader in a1 and from Chrome's accessibility tree, so what a real screen reader says for the member table, the filter chips, the dialog, and the browser's validation message was not checked.
* 3.3.1, All pages and screens: Testing used headless Chromium only; Firefox, Safari, and touch devices were not tested. The error messages for the "Email address" field come from the browser, and their text was read from the field's validationMessage property, because headless Chromium does not draw the message bubble in screenshots. How the bubble looks on screen and how other browsers word it were not checked.

### Criteria no page covers

No page or screen in the audit was tested for these criteria.

* 2.4.5, All pages and screens: Needs at least two pages or screens to compare; this audit covers one.
* 3.2.3, All pages and screens: Needs at least two pages or screens to compare; this audit covers one.
* 3.2.4, All pages and screens: Needs at least two pages or screens to compare; this audit covers one.
* 3.2.6, All pages and screens: Needs at least two pages or screens to compare; this audit covers one.

## Scope and method

| ID | Page or screen | Location | States tested | Findings |
| --- | --- | --- | --- | --- |
| P1 | https://hypothesi.github.io/a11ied/demo/team/ | https://hypothesi.github.io/a11ied/demo/team/ | Status filter chips chosen in turn, Invite member dialog open, Row icon buttons activated, Invite dialog after empty and invalid submits, After an invitation is sent, Member filter with text typed, After an invitation is sent from the keyboard, Invite dialog after an empty submit, Page at 320 px wide, Invite dialog after an empty or invalid submit, Page at 320 px wide and at 400 percent zoom | 14 |

Each page or screen was tested in passes that group related success criteria: names and structure as assistive technology receives them, keyboard operation, visual presentation, media and motion, forms, and pointer input. Checks that compare pages were run once across the whole set.

An automated scan (axe-core and page measurements) ran first. A failure the scanner is certain of is reported directly. Scanner output is never used to pass a criterion: every pass, not-applicable, and remaining failure was decided by an auditing agent that operated the page and inspected the result.

Each page was judged in every state it can reach that the auditor found, such as open menus, dialogs, and forms showing errors; the scan lists the controls that open them so none is skipped by accident. The scope table names the states tested. A state left untested appears under "Limits and undecided checks".

A criterion fails when at least one audited page or screen fails it. "Not verified" marks a criterion the auditor tried and could not decide, with the reason. "Not evaluated" marks a criterion that no test pass in this audit covers. Results apply to the audited scope on the audit dates and do not cover pages, states, or content outside it.
