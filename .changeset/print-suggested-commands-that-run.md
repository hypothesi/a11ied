---
'a11ied': patch
---

The commands `a1 check` suggests now run as printed.

- A URL with a character the shell acts on, such as `&` in a query string, is printed in single quotes in `a1 sr walk` and `a1 audit init`.
- `a1 check` on a file or on `--html` no longer suggests `a1 sr walk`, which opens only http(s) URLs. With `--html` or standard input it no longer suggests `a1 audit init inline-html`.
- The command `a1 pattern pending` prints for recording a row now includes `--selector <css>`, which `a1 pattern record` requires.
