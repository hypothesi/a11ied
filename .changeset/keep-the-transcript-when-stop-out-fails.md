---
'a11ied': patch
---

`a1 sr stop --out <path>` now checks the path before it stops the session. A path that is a folder, or one that cannot be written, exits 2 and leaves the session running, so the transcript is still there to save. The session stopped first and the transcript was lost. The MCP `sr_session` tool does the same for `stop` with `out`.
