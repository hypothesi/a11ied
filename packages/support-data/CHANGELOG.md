# @a11ied/support-data

## 0.4.2

### Patch Changes

- [`1eae285`](https://github.com/hypothesi/a11ied/commit/1eae285511ab5185880ab711265ba5c3d59753f7) - Compatibility messages now give the screen reader's version. The VoiceOver results that
  a11ied recorded on macOS stored the version of the automation driver (`0.0.1-VoiceOver4`)
  as the screen reader version. They now store the macOS version, which is how ARIA-AT
  identifies VoiceOver, so the `environmentKey` of those four environments changed. A
  message also leaves out a version that the data does not have: `(Windows)` instead of
  `(Windows Not recorded by ARIA-AT)`. `@a11ied/support-data` exports
  `formatNameAndVersion`, which does the same for your own output.

## 0.4.1

No changes in this release.

## 0.4.0

No changes in this release.

## 0.3.1

No changes in this release.

## 0.3.0

No changes in this release.

## 0.2.0

No changes in this release.

## 0.1.1

No changes in this release.

## 0.1.0

First release.

- Isolated test cases for ARIA roles, attributes, and HTML elements, each with RFC 2119
  assertions (`listTestCases`, `getTestCaseBySlug`, `resolveCaseAssertions`).
- Test runs recorded with real screen readers and the simulated reader, keyed by screen
  reader, browser, and operating system version, with the speech transcript of each run
  (`listEnvironments`, `getRunsForTest`, `getRunForTestAndEnvironment`).
- W3C ARIA-AT test plans and their published results (`listAriaAtPlans`,
  `getAriaAtPlanBySlug`, `getAriaAtSummary`).
