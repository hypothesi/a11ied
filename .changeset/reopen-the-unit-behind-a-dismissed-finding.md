---
'a11ied': patch
---

`a1 audit finding dismiss` and the `audit_finding` MCP tool now reopen a unit when the
dismissal leaves a failure that unit recorded with no finding to describe it. The command
prints the reopened unit, and its JSON output lists it in `reopenedUnits`. Before, the
report said a success criterion failed and listed no finding for it.
