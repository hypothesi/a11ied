---
'a11ied': patch
---

`a1 sr stop` now returns after the session's background process has exited. A script that
removes the state directory or starts the next session right after `a1 sr stop` no longer
races the old session's cleanup.
