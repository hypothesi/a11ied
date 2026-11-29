---
'a11ied': patch
---

`a1 sr elements`, `a1 sr goto`, `a1 sr read-all`, and the matching test API calls such as
`sr.elements('control')` no longer return a cut-off list on the simulated reader. Each
jump to the next element walks the page item by item, and the old time limit allowed
50 ms per element. A page with many items between controls, or a busy CI machine,
returned only the first few. Loops on the simulated reader now get at least 30 seconds.
