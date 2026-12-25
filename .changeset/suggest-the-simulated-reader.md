---
'a11ied': patch
---

The commands that a1 suggests no longer start VoiceOver by surprise. The `a1 sr walk`
command that `a1 check` prints, and lists in `nextCommands`, now has `--sr virtual`. The
"No active screen reader session" message now suggests
`a1 sr start <url> --sr virtual` and says that without `--sr` the command starts the
screen reader that is set up on the computer.
