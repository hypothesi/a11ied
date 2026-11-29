---
'a11ied': minor
---

`a1 wcag` and `a1 pattern` now suggest what a mistyped lookup meant. `a1 wcag 1.4.33`
asks "Did you mean 1.4.3 Contrast (Minimum), or 1.4.13 Content on Hover or Focus?", and
`a1 pattern buton` suggests `button`. A criterion id typed without dots, such as `143`,
and a slug with a typo also find their criterion. With `--json`, the ids are in
`errors[0].details.suggestions`.
