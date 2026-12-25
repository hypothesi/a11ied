---
'a11ied': patch
---

`a1 check` now reports a criterion as relevant when the scan fails an element under it or cannot decide one. A page with images that have no `alt` printed `failed` and `not seen` on the same row for 1.1.1 Non-text Content in `a1 check --verbose`, and left the criterion out of the "Check by hand" list. In `--json`, `result.criteria[].relevance` is now `relevant` for these criteria.

The legend under the `--verbose` table now uses the same words as the "Applies here" column: `yes`, `not seen`, `n/a`, and `unclear`.
