---
'a11ied': patch
---

The simulated screen reader no longer stays on an item that the page has hidden or
removed. Before, after a modal dialog closed, `a1 sr read`, `next` and `find` kept
returning the dialog's last button, and `a1 sr top` and `a1 sr walk` failed with
`virtual-tree-edge-unavailable`. The next command that moves the cursor or sends keys
now first moves the cursor to the element that has keyboard focus, or to the start of the
page when focus was lost with the item, as a real screen reader does. A command that only
reads does not move it, so a transcript of a silent page change stays empty.
