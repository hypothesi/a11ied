---
'a11ied': patch
---

`a1 sr batch --continue` now reports each step's own result after a step times out. Before, every step after the timeout got the reply meant for the step before it.
