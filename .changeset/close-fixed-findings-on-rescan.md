---
'a11ied': patch
---

`a1 audit scan` now removes a scan finding from a page when a later scan of that page no longer reports it. A defect that was fixed stayed open in `a1 audit findings` and in the report, however many times the page was scanned again. A finding a worker recorded, and one a reviewer dismissed, are not changed.
