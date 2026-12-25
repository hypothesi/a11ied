---
'a11ied': patch
---

A screen reader session process now exits when its session ends, even when another `a1 sr` command arrives while it shuts down. That command restarted the idle timer, so the process stayed running with no session for the length of `--idle-timeout`, 30 minutes by default, and did not respond to a stop signal. It happened most often after `a1 sr open` failed to load a page, which ends the session.
