---
'a11ied': patch
---

The MCP tools `sr_session` and `sr_action` now list their parameters. An MCP client saw both tools with no parameters, so an agent had to work out `action`, `target`, `url`, and `payload` from the tool descriptions. A call with a missing field now gets an error that says which field is missing.
