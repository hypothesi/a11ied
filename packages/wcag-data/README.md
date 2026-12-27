# @a11ied/wcag-data

`@a11ied/wcag-data` downloads the WCAG source files and generates the pinned, normalized data files that a11ied reads.

This is an internal package of [`a11ied`](https://www.npmjs.com/package/a11ied). It is published because `a11ied` depends on it, and its API can change in any release. Install `a11ied` instead.

This package:

- keeps raw upstream sync inputs under `data/raw/`
- keeps committed generated artifacts under `data/generated/`
- writes a committed `generated-provenance.json` manifest for the normalized outputs
- exports the functions that sync, normalize, and validate that data, and `getWcagDataDirectories()`, which returns the paths of those folders

## update workflow

Run these from the repo root, in this order:

```sh
npm run wcag:sync
npm run wcag:validate
npm run standards
```

The same steps with the workspace-local scripts:

```sh
npm run sync --workspace @a11ied/wcag-data
npm run validate --workspace @a11ied/wcag-data
npm run standards
```

What to review after a sync:

- `mobile-guidance.json` should keep an entry for every criterion WCAG2Mobile covers; entries move from `placeholder` to `guidance` as the task force writes them, never back
- `apg-patterns.json` should keep 30 patterns (28 of them have examples) and 68 examples. Eight of those examples have no tables, because the APG documents the landmarks with prose alone
- raw inputs, which Git ignores, should appear only under `packages/wcag-data/data/raw/`
- committed normalized artifacts should change only under `packages/wcag-data/data/generated/`
- `generated-provenance.json` should point back to the approved WCAG, ACT, Quickref, APG, and `axe-core` sources
- regression fixtures and tests should still agree on representative criteria like `1.3.1`, `2.4.3`, `3.3.8`, and `4.1.3`

## raw and generated files

- Raw synced inputs go under `packages/wcag-data/data/raw/`. Git ignores them, so they exist only after you run `npm run wcag:sync`. On a fresh checkout, `npm run wcag:validate` checks the committed generated artifacts alone.
- `data/generated/` ships in the published package next to `dist/`; `@a11ied/wcag-engine` reads it from there.
- The sync writes these files to `data/generated/`:
   - `criteria.<version>.json`
   - `criteria-by-level.<version>.json`
   - `test-methods.<version>.json`
   - `strategy.<version>.json`
   - `test-method-summary.<version>.json`
   - `slug-index.<version>.json`
   - `technique-index.<version>.json`
   - `failure-index.<version>.json`
   - `axe-rules.<version>.json`
   - `act-rules.<version>.json`
   - `understanding.<version>.json`
   - `technique-bodies.<version>.json`
   - `documents-content.json`
   - `mobile-guidance.json`
   - `apg-patterns.json`
   - `generated-provenance.json`

## sync steps

`npm run wcag:sync` runs the main sync and then three more steps:

- A second step (`syncDocumentArtifacts`) fetches the Understanding documents and technique bodies, at low concurrency and with a pause between requests. It merges its results onto whatever is already committed, so an incomplete run only adds to the corpus.
- Each technique has a `url` to its W3C technique page, and each criterion has an `understandingUrl`. The Understanding document and the technique body are also copied into the data, converted from HTML to Markdown, under `understanding.<version>.json` and `technique-bodies.<version>.json`. The W3C Document License permits this conversion to help implementation. See `NOTICE.md`.
- A third step (`syncMobileGuidance`) fetches WCAG2Mobile's per-criterion guidance from the `w3c/matf` source files and writes `mobile-guidance.json`. It requests every Level A and AA criterion across both pinned WCAG versions and treats a 404 as "the document does not cover this criterion". The file is not version-scoped, because WCAG2Mobile applies WCAG 2.2 to mobile and criterion ids are stable across 2.1 and 2.2. See `NOTICE.md`.
- A fourth step (`syncApgPatterns`) fetches the ARIA Authoring Practices Guide's example index, its pattern index, and every example source file. That is 70 requests. The step writes the keyboard support tables and the role, property, state, and tabindex tables to `apg-patterns.json`. The file is not version-scoped either: the APG describes ARIA patterns, which do not change between WCAG 2.1 and 2.2. The guide is published under the W3C Software and Document License rather than the W3C Document License. See `NOTICE.md`.
