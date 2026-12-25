---
'@a11ied/compat': patch
'@a11ied/support-data': patch
---

Compatibility messages now give the screen reader's version. The VoiceOver results that
a11ied recorded on macOS stored the version of the automation driver (`0.0.1-VoiceOver4`)
as the screen reader version. They now store the macOS version, which is how ARIA-AT
identifies VoiceOver, so the `environmentKey` of those four environments changed. A
message also leaves out a version that the data does not have: `(Windows)` instead of
`(Windows Not recorded by ARIA-AT)`. `@a11ied/support-data` exports
`formatNameAndVersion`, which does the same for your own output.
