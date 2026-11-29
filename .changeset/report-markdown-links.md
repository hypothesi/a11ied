---
'a11ied': patch
---

The Markdown audit report from `a1 audit report` now links to its screenshots with paths
that work from the report folder, links each finding ID in its tables to the finding, and
shows selectors as code. Markup written in a finding, such as `<label>`, is no longer
hidden when the Markdown is viewed on GitHub. `renderMarkdownReport` takes an optional
`linkEvidence` function.
