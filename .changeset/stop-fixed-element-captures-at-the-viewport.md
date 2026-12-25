---
'a11ied': patch
---

`a1 capture --selector` no longer draws the part of a fixed element that lies outside the
viewport. Before, a picture of a dialog at `--zoom 4` showed buttons that no scroll
position brings into view, so the picture hid the defect it was taken to record, and the
outline was drawn in the wrong place. The picture of a fixed element now ends at the
viewport, and the output has a line such as
`Selected element: fixed in place, cut off by the viewport: 63px at the bottom`. With
`--json` the same numbers are in `cutOffByViewport`. Screenshots in an audit report
change in the same way.

The outline is now also drawn for an element inside a dialog opened with `showModal()`.
Before, the dialog covered it.
