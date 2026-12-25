---
'a11ied': patch
---

`a1 check`, `a1 axe`, `a1 tree`, `a1 pattern check`, and the MCP tools that load a page now
exit 3 when the address answers with an HTTP error status, 400 or higher. Before, they
checked the server's error page and reported on it, so a mistyped address or a page that
needed a sign-in passed `a1 check` in CI with exit 0. The error states the status code.
