---
'a11ied': minor
---

When a finding occurs at the same location on several pages, such as a shared header, the
HTML and Markdown audit reports state the location once and list the pages. The HTML
report shows the first page's screenshot and keeps the others in a list that expands.
Every page and screenshot is still listed. Each finding in the JSON report has a new
`places` list with its occurrences grouped by location.
