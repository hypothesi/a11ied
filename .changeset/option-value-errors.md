---
'a11ied': patch
---

Option values that are not allowed now stop the command with a usage error (exit code 2)
that says what to pass. `a1 search --kind`, `a1 check --fail-on` and `--level`,
`a1 audit` `--platform`, `--level`, `--kind`, and `--severity`, and
`a1 pattern record --outcome` and `--mode` list the allowed values instead of printing a
stack trace. `--timeout` on `a1 axe`, `a1 tree`, `a1 check`, and `a1 capture`,
`a1 search --limit`, `a1 audit log --limit`, `a1 capture --zoom`, and
`a1 sr transcript --after-index` reject a value that is not a number instead of ignoring
it.
