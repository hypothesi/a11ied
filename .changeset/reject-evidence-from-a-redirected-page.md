---
'a11ied': patch
---

`a1 audit submit` and the `audit_submit` MCP tool now reject a finding's screenshot when
the audited page redirects to another page, such as a sign-in page. Before, the picture of
the sign-in page was saved as evidence for the audited page.

`a1 audit submit` has a new `--storage-state <file>` option, and `audit_submit` a new
`storageStatePath` parameter, to take those screenshots signed in.
