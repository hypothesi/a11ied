---
'a11ied': patch
---

`a1 sr focus --window-title` and `--app` now work for a name that contains a double quote, such as `My "Draft" doc`. The quote ended the text early in the AppleScript that `a1` runs on macOS, which failed with a syntax error and let the rest of the name run as script.
