---
'a11ied': patch
---

`a1 audit scan` no longer scans the error page of an address that answers with an HTTP error such as 404 or 500. It reports that the page was not scanned, where it used to record the error page's failures under the audited page's name. `a1 audit discover` no longer adds a page that a redirect took to another site, and lists it as skipped.
