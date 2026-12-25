---
'a11ied': patch
---

`a1` no longer stops an unrelated program when it cleans up a session that ended without `a1 sr stop`. After a restart or a crash, the process ID saved with the session could belong to another program, and the next `a1` command sent that program a stop signal. `a1` now checks that the process is the session's own before it signals it.
