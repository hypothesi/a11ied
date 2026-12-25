---
'a11ied': patch
---

On the simulated screen reader, `a1 sr escape` and `a1 sr press Escape` now close a dialog opened with `showModal()` and a `popover` element. The key press came from a script in the page, which a browser does not act on, so a correct dialog stayed open and a test of "Escape closes the dialog" failed. The same applies to `escape()` and `press('Escape')` in `a11ied/test` and `a11ied/vitest` when the test opens a URL.
