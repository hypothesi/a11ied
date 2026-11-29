---
'a11ied': minor
---

An unknown command or option, a missing argument, or a missing required option now exits
with code 2, the usage error code, instead of 1. With `--json`, these errors also print
the error envelope to standard output, with codes such as `unknown-option` and
`missing-argument`. A command line that names no known command reports the family `a1`.
