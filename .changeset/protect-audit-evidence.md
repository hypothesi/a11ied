---
'a11ied': patch
---

`a1 audit submit` now checks that the worker holds the unit before it takes any screenshot, and each submission saves its screenshots under new file names. A submission that was rejected, or a unit that was tested again after `a1 audit reopen`, could replace the screenshot of a finding that was already accepted. Submitting also extends the worker's claim, so a worker correcting a rejected submission keeps its unit.
