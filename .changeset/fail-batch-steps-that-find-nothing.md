---
'a11ied': patch
---

`a1 sr batch` now fails a `find`, `goto`, or `wait` step that did not find what it was asked for, and exits 4, as `a1 sr find`, `a1 sr goto`, and `a1 sr wait --for` do when run alone. The batch marked these steps as passed and exited 0.
