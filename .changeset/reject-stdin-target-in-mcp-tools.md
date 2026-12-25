---
'a11ied': patch
---

The MCP tools that take a page (`check`, `run_axe`, `tree`, and the pattern tools) now reject `target: "-"` with an error that says to pass the markup in `html`. The call never answered, because the server waited for HTML on the stream that MCP messages arrive on. The error for a call with neither `target` nor `html` no longer suggests `-`.
