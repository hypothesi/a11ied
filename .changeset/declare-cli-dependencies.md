---
'a11ied': patch
---

`a1` now declares every package it loads. It loaded `playwright`, `axe-core`, `jsdom`, `yaml`, and the MCP SDK without listing them, so it ran only when the package manager put them where `a1` could find them. In a project that already had a different version of one of them, `a1` loaded the project's version, and under an install with no hoisting it did not start.
