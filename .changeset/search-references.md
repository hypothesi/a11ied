---
'a11ied': patch
---

`a1 search` now finds W3C techniques, failures, and axe rules. `--kind technique`,
`--kind failure`, and `--kind axe-rule` used to return nothing. An exact id such as
`a1 search G18` or `a1 search color-contrast` lists that entry first, and `--kind` no
longer drops matches that ranked below the limit in another kind. The MCP search tool
returns the same rows.
