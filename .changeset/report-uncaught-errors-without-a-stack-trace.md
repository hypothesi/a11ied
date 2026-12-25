---
'a11ied': patch
---

Three errors no longer print a Node.js stack trace and exit 1, which is not an exit code `a1` documents. Each now prints the one-line error, and the JSON error envelope with `--json`.

- `a1 sr wait --timeout abc` exits 2.
- `a1 audit dashboard --audit <id>` for an audit that does not exist exits 2. A port that is already in use exits 5 with the reason.
- `a1 check <page> --json --out <folder>` exits 5 with the reason.
