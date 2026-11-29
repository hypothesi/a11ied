---
'a11ied': patch
---

`a1 audit dashboard --port` now rejects a value that is not a port number from 1 to 65535
with a usage error (exit code 2). Before, a value such as `abc` started the server on a
random port.
