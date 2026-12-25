# Contributing to a11ied

Bug reports, wrong results, docs fixes, and code are all welcome. This page explains how to
set up the repository, check a change, and open a pull request.

By taking part, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Report a problem

Open an [issue](https://github.com/hypothesi/a11ied/issues/new/choose) and pick the
template that fits:

- **Bug report**: a command crashes, hangs, or does something other than what the docs
  say.
- **Wrong result**: a scan, a screen reader session, or an audit reports something that
  is not true about the page.
- **Feature request** or **Docs**: something is missing or unclear.

Include the output of `a1 doctor`. It shows the a11ied version, the browser a11ied found,
and which screen readers are set up.

## Find something to work on

Issues labeled
[good first issue](https://github.com/hypothesi/a11ied/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22)
are small and say which files to change. Comment on one before you start, so two people
do not work on the same thing. For a larger change, open an issue first to agree on the
approach.

## Set up the repository

You need Node.js 24 or later and a Chromium browser: Google Chrome, Microsoft Edge, or the
one `npx playwright install chromium` downloads.

```sh
git clone https://github.com/hypothesi/a11ied.git
cd a11ied
npm ci
npm run build
```

The [README](README.md#workspaces) lists the workspaces and what each one does. To run
the CLI you just built, use `node packages/cli/dist/cli.js` in place of `a1`.

## Check a change

Run these from the repository root before you open a pull request:

```sh
npm run standards   # lint, format check, typecheck, and build
npm test            # the Vitest suite
```

Depending on what you changed, also run:

- `npm run test:browser` for code under `a11ied/browser` (files named
  `*.browser.test.ts`). It runs in the Chromium build that Playwright downloads, so run
  `npx playwright install chromium` once first.
- `npm run prose` for the README, the docs site, and other prose. It runs
  [Vale](https://vale.sh) with the project's plain English style.
- `npm run dev:docs` to see a docs page change in the browser.
- `npm run smoke:sr -- --sr virtual` for screen reader session code. CI runs the same
  script with VoiceOver and NVDA after a change reaches `master`.

`npm run format` fixes formatting. Use 3-space indentation.

## Open a pull request

- Keep each pull request to one change, and keep formatting-only changes separate.
- Write commit messages as
  [Conventional Commits](https://www.conventionalcommits.org/), for example
  `fix: report the installed version from a1 doctor`.
- If the change affects people who use `a11ied`, `@a11ied/compat`, or
  `@a11ied/support-data`, run `npx changeset` and describe the change for them.
  [.changeset/README.md](.changeset/README.md) explains which package to pick and how to
  write the entry. Tests, CI, docs, and refactoring need no changeset.
- Check the license of any dependency you add. MIT, Apache-2.0, BSD, and ISC are fine. A
  copyleft license such as GPL, LGPL, or MPL needs a maintainer's approval first; see
  [the dependency policy](internal-docs/dependency-licenses.md).

## License

a11ied is [MIT licensed](LICENSE). Your contributions are licensed the same way.
