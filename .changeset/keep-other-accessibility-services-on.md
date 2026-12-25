---
'a11ied': patch
---

`a1 talkback on` and `a1 talkback off` now add TalkBack to, or remove it from, the
accessibility services enabled on the Android device. Before, `on` made TalkBack the only
enabled service and `off` cleared the list, which turned off Switch Access and any other
service that was on.

`a1 talkback walk` now exits 3 at once when no device is attached. Before, it waited
without output until you pressed Ctrl+C. Every `adb` command a1 runs now stops after 20
seconds. The `talkback` MCP tool has both changes.
