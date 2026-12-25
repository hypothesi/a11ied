---
'a11ied': patch
---

`a1 sr expect` with no active session now exits 2 with the `missing-session` error, as every other `a1 sr` command does. It exited 3 with `session-not-found`, so a script could not tell a missing session from a machine that is not set up.
