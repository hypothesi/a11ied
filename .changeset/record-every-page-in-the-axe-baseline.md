---
'a11ied': patch
---

`a1 axe <page> <page> --baseline <file> --update-baseline` now records the findings of
every page it scans. Before, the baseline file kept the findings of one page only, so the
next run with `--baseline` failed on the other pages.
