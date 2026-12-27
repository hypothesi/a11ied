# `@a11ied/support-data`

Versioned screen reader and assistive technology compatibility dataset published by
`a11ied`. Includes:

- Isolated specification test cases and RFC 2119 assertions (`listTestCases`,
  `getTestCaseBySlug`, `resolveCaseAssertions`)
- Test runs recorded with real assistive technologies, each with its verbatim speech
  transcript and its exact environment: device, OS and version, browser and version, and
  screen reader and version (`listEnvironmentFiles`, `listEnvironments`, `getRunsForTest`)
- Synchronized W3C ARIA-AT Community Group test plans and finalized environment reports
  (`listAriaAtPlans`, `getAriaAtPlanBySlug`, `listAriaAtEnvironments`, `getAriaAtSummary`)
- Unified per-feature compatibility summaries (`listFeatures`, `getFeatureReport`)
- Types and helpers that import no Node.js modules and are safe in a browser, from
  `@a11ied/support-data/types`
