---
'a11ied': patch
---

Fixes for `a1 pattern check`, `a1 pattern pending`, and the matching MCP tools:

- A judgment recorded for an address with a `#fragment` now applies when you check that
  page. `pattern check` kept the fragment in the address it looked judgments up by, and
  `pattern record` removed it.
- `--setup` keys are now pressed with focus in the widget. They were pressed before the
  widget had focus, so the page body received them.
- `pattern pending` no longer lists an attribute row that the check finds present. Its
  suggested `pattern record` command now repeats your target, `--selector`, and
  `--click`, so it runs after you fill in the outcome and the note.
- The MCP `pattern_check` tool takes `resultsFile`, as `pattern_record` and
  `pattern_pending` do.
- A chord prints as `Shift + Tab`, not `Shift / Tab`. In JSON, each entry of a row's
  `keys` is now one alternative, with the keys of a chord joined by `+`.
- An attribute that refers to a missing id prints `BROKEN REF` in the Result column, and
  an example with one keyboard table no longer prints `keyboard table ""`.
