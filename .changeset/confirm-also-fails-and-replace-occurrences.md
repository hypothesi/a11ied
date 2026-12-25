---
'a11ied': patch
---

Two fixes to `a1 audit submit` (and the `audit_submit` MCP tool):

- An entry in `confirm` can give `alsoFails`, the same way a new finding can. Before, the
  key was dropped without a message, and an automated finding could not be recorded
  against a second criterion.
- When a reopened unit is submitted again, the occurrences it reports replace the ones it
  recorded before. Before, each finding listed both, and there was no way to change an
  occurrence's screenshot or location.
