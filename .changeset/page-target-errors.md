---
'a11ied': patch
---

`a1 axe`, `a1 check`, `a1 tree`, `a1 pattern check`, and `a1 sr start` explain a page they
cannot load. A host typed without a scheme, such as `a1 axe example.com`, now fails with
exit code 2 and suggests `https://example.com`, and a missing file says so instead of
printing a browser error about a `file://` URL. A server that is not running now reports
`target-unavailable` with exit code 3 instead of `internal-error` with exit code 5, and
error messages no longer include Playwright's call log or terminal color codes.
