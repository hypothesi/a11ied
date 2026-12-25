---
'a11ied': patch
---

When `a1 sr open` cannot load the page, the error now says that the screen reader session
ended and to start a new one with `a1 sr start`. The session already ended in that case,
but the error did not say so, and the next `sr` command failed with "No active screen
reader session". With `--json`, the error details have `sessionEnded: true`.
