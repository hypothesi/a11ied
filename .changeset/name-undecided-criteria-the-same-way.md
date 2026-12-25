---
'a11ied': patch
---

The audit report and `a1 audit status` now use the same words for a criterion with no
result:

- "Not verified" means the auditor tried and could not decide. "Not evaluated" means no
  test pass covers the criterion, such as a criterion that compares pages in an audit of
  one page. The report summary counts them apart. Before, it added both under "Not
  verified" while the criteria table said "Not evaluated".
- The report section "Not verified" is now "Limits and undecided checks", because it also
  lists limits of the testing on criteria that have a result.
- `a1 audit status` explains "not evaluated" when the count is above zero, so a finished
  audit of one page no longer looks as if work is missing.
- `a1 audit limitation --criterion` and the `audit_limitation` tool take several criteria
  separated by commas. The report lists the limitation once.
- "States tested" in the report lists a state once when several test passes covered the
  same controls under different names. A work packet lists the state names other passes
  recorded on the page, so workers reuse them.
- A screenshot in the HTML report is shown whole unless it is taller than it is wide.
  Before, a 1280 by 1024 capture lost its bottom edge.
