---
'a11ied': patch
---

`a1 audit scan` records more accurate facts about a page:

- The heading list leaves out headings that are not shown, such as the heading of a
  closed dialog.
- The `forms` signal lists the fields under `controlsShownOnLoad` (before, `controls`)
  and counts the others in `controlsNotShownOnLoad`, so a form inside a closed dialog is
  no longer missing without a trace.
- In the list of states, controls that have no name and the same class now each have
  their own label and selector, such as `button.icon-button (2 of 3)` and
  `button >> nth=2`. Before, they all had the selector `button.icon-button`, which
  matched every one of them.
- A screenshot of a failing element no longer shows a focus ring on a nearby control
  that the scan's keyboard check left focused.
