---
'a11ied': patch
---

The first line of a failed `a1 check` and the `Verdict` line of a failed `a1 axe` now read
`10 failing elements under 3 rules` instead of `10 problems to fix`. The old count was of
failing elements, but it was printed above a list of criteria and rules, so it read as a
count of those. A script that matches the old text needs the new text; `--json` output is
unchanged.
