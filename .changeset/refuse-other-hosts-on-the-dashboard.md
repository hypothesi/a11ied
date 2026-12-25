---
'a11ied': patch
---

`a1 audit dashboard` now answers only requests addressed to `127.0.0.1` or `localhost`, and returns 403 for any other host name. A website open in the same browser could point its own host name at `127.0.0.1` and read the audit status and report.
