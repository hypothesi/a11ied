---
'a11ied': patch
---

`a1 audit init --id` and the `--worker` name now accept only letters, digits, `.`, `-`, and `_`. A value such as `../x` created the audit, or the worker's screen reader state, outside `.a11ied/audits`. The `export A11IED_STATE_DIR=` line in a work packet now quotes the folder, so it works when the path has a space.
