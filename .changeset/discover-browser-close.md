---
'a11ied': patch
---

`a1 audit discover` and the `audit_discover` MCP tool now close their browser when the storage state file cannot be loaded. Before, each failed run left a Chromium process running.
