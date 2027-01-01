![a11ied: automated screen reader and WCAG testing](.github/assets/header.png)

`a11ied` is a CLI-first accessibility toolkit. It does three jobs:

- **Look things up**: [WCAG criteria, techniques](https://hypothesi.github.io/a11ied/reference/wcag-data/), [test methods](https://hypothesi.github.io/a11ied/test-methods/), and [ARIA patterns](https://hypothesi.github.io/a11ied/guides/patterns/), pinned from the W3C sources.
- **Check while you build**: [axe scans](https://hypothesi.github.io/a11ied/guides/violations/), the accessibility tree, [screenshots at a viewport or focus stop](https://hypothesi.github.io/a11ied/guides/visual-checks/), [real screen reader sessions](https://hypothesi.github.io/a11ied/guides/screen-reader/) with VoiceOver and NVDA through Guidepup, and [TalkBack on Android](https://hypothesi.github.io/a11ied/guides/mobile/) over adb.
- **Audit**: run an [agent-driven WCAG audit](https://hypothesi.github.io/a11ied/guides/audit/) of a site, page, feature, or mobile app, with durable progress, parallel workers, a live dashboard, and a client-ready report.

The [docs site](https://hypothesi.github.io/a11ied/) has the guides and reference, starting
with the [quickstart](https://hypothesi.github.io/a11ied/quickstart/).

[![Watch how a11ied works, a video with captions and a transcript](.github/assets/video.jpg)](https://hypothesi.github.io/a11ied/)

## try it in the browser

- [Playground](https://hypothesi.github.io/a11ied/playground/): run the simulated screen reader on a test case or a practice page in your browser, and read the transcript of what it announced.
- [Screen reader compatibility](https://hypothesi.github.io/a11ied/compatibility/): a "Can I use" for screen readers. Search an ARIA role, attribute, or HTML element to see what each screen reader announces for it, by browser and operating system, from a11ied's recorded runs and W3C ARIA-AT reports. `@a11ied/compat` checks the same data from code.

## install

```sh
npx a11ied setup
```

Setup needs Node.js 24 or later. It offers to:

- install the `a1` command globally (it is also available as `a11ied`)
- add the a11ied skills and MCP server to your AI coding agents
- set up VoiceOver or NVDA

To use a11ied as a library or in tests, run `npm install a11ied` in your project.

The a11ied plugin installs the skills and the MCP server together in Claude Code, Codex,
GitHub Copilot CLI, Gemini CLI, and Antigravity. In Claude Code:

```sh
claude plugin marketplace add hypothesi/a11ied
claude plugin install a11ied@a11ied
```

[Set up an AI agent](https://hypothesi.github.io/a11ied/guides/agents/#plugin) has the
commands for the other agents.

## first commands

```sh
a1 doctor                    # check this machine and list the setup steps still needed
a1 setup                     # connect AI agents, set up VoiceOver or NVDA, then re-check
a1 update                    # install the latest version
a1 wcag 4.1.3                # one criterion: techniques, failures, test method, next command
a1 wcag rule color-contrast  # an axe rule mapped back to its criteria and fixes
a1 pattern combobox          # the ARIA pattern: its keyboard and attribute tables
a1 check http://localhost:3000  # scan one page while you build
a1 help-all
```

The [CLI reference](https://hypothesi.github.io/a11ied/reference/cli/) describes every command. [Set up VoiceOver or NVDA](https://hypothesi.github.io/a11ied/guides/screen-reader/#setup) explains what `a1 setup` and `a1 doctor` do on each platform.

## guides and reference

The [`a11ied` package README](packages/cli/README.md) shows the main commands for each
job. The docs site explains the rest:

- **Audit a site, page, or app**: the [audit guide](https://hypothesi.github.io/a11ied/guides/audit/) covers the workflow, and [internal-docs/audit-architecture.md](internal-docs/audit-architecture.md) explains the design.
- **Work with an AI agent**: [Set up an AI agent](https://hypothesi.github.io/a11ied/guides/agents/) covers the skills in [`packages/skills/`](packages/skills) and the [MCP tools](https://hypothesi.github.io/a11ied/reference/mcp/).
- **Drive a screen reader from a test**: [Write screen reader tests](https://hypothesi.github.io/a11ied/guides/testing/) and [Test with Vitest](https://hypothesi.github.io/a11ied/guides/vitest/).
- **Call a11ied from code**: the [runtime API](https://hypothesi.github.io/a11ied/reference/api/) reference.

## workspaces

The repo is split into npm workspaces. Three of them are packages people install: `a11ied` from `packages/cli`, `@a11ied/compat` (the [compatibility API](https://hypothesi.github.io/a11ied/guides/compatibility-api/)), and `@a11ied/support-data` (the data behind the [compatibility tables](https://hypothesi.github.io/a11ied/compatibility/)). The other `@a11ied/*` packages are internal. They are published only because `a11ied` depends on them, and their APIs can change in any release.

- [`packages/contracts`](packages/contracts): shared schemas and result shapes (`@a11ied/contracts`)
- [`packages/audit`](packages/audit): audit storage, work units, findings, progress, dashboard, and reports (`@a11ied/audit`)
- [`packages/core`](packages/core): browser, axe, screen reader driver, audit scans, and page checks (`@a11ied/core`)
- [`packages/guidepup`](packages/guidepup): VoiceOver, NVDA, and simulated screen reader adapters (`@a11ied/guidepup`)
- [`packages/mcp-server`](packages/mcp-server): the MCP server behind `a1 mcp` (`@a11ied/mcp-server`)
- [`packages/wcag-data`](packages/wcag-data): normalized WCAG data artifacts (`@a11ied/wcag-data`)
- [`packages/wcag-engine`](packages/wcag-engine): lookup and search APIs over the WCAG data package (`@a11ied/wcag-engine`)
- [`packages/earl`](packages/earl): builds W3C EARL 1.0 accessibility reports as JSON-LD (`@a11ied/earl`)
- [`packages/cli`](packages/cli): end-user command line entrypoint (published as `a11ied`)
- [`packages/compat`](packages/compat): screen reader compatibility checks for editors, linters, and bundlers (`@a11ied/compat`)
- [`packages/support-data`](packages/support-data): the recorded screen reader test cases and results `@a11ied/compat` reads (`@a11ied/support-data`)
- [`packages/act-conformance`](packages/act-conformance): runs a11ied against the W3C ACT test cases (not published)
- [`packages/docs`](packages/docs): Astro docs site (not published)
- [`packages/knowledge`](packages/knowledge), [`packages/observe`](packages/observe): page signal extraction and page measurements used by scans
- [`packages/skills`](packages/skills): the `a11ied` (development checks) and `a11ied-audit` (audits) Agent Skills

## develop

```sh
npm install
npm run standards
npm test
```

[CONTRIBUTING.md](CONTRIBUTING.md) explains how to set up the repository, check a change,
and open a pull request.

## standards data workflow

[Maintaining the WCAG data](internal-docs/maintaining-wcag-data.md) describes the data
files. To refresh the pinned WCAG artifacts, run these from the repo root:

```sh
npm run wcag:sync
npm run wcag:validate
npm run standards
npm test
```

- `npm run wcag:sync` downloads the approved WCAG, ACT, Quickref, WCAG2Mobile, and ARIA Authoring Practices Guide sources into `packages/wcag-data/data/raw/`, and regenerates the committed normalized artifacts in `packages/wcag-data/data/generated/`.
- `npm run wcag:validate` checks the generated artifacts, and the raw inputs when they are present.
- `npm run standards` checks that lint, typecheck, and builds still pass across the repo.
- `npm test` runs the full Vitest suite.

If the generated diffs look wrong, stop there. The provenance manifests and regression fixtures are supposed to make surprising changes obvious.

[packages/wcag-data/README.md](packages/wcag-data/README.md) lists what to review after a sync.

## releases

Every published package shares one version, and [Changesets](https://changesets.dev)
writes the changelogs. When a pull request changes what users of `a11ied`,
`@a11ied/compat`, or `@a11ied/support-data` get, run `npx changeset` and describe the
change for them. [.changeset/README.md](.changeset/README.md) says how to write one, and
[the release checklist](internal-docs/maintainer-release-checklist.md) covers publishing.
