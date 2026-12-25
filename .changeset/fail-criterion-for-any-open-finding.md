---
'a11ied': patch
---

An audit report now fails a criterion whenever an open finding names it. A finding the scan recorded on a page limited to other test passes, with `--passes`, left its criterion passing, and a finished audit could report "no failures" above a critical finding.
