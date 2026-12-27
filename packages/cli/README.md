![a11ied: automated screen reader and WCAG testing](https://raw.githubusercontent.com/hypothesi/a11ied/master/.github/assets/header.png)

`a11ied` is a CLI-first accessibility toolkit. Use it from the terminal, from tests, or through an MCP server.

**[Docs](https://hypothesi.github.io/a11ied/)** · [Quickstart](https://hypothesi.github.io/a11ied/quickstart/) · [Playground](https://hypothesi.github.io/a11ied/playground/) · [Screen reader compatibility](https://hypothesi.github.io/a11ied/compatibility/) · [CLI reference](https://hypothesi.github.io/a11ied/reference/cli/) · [Changelog](https://github.com/hypothesi/a11ied/blob/master/packages/cli/CHANGELOG.md)

a11ied does three jobs:

- **Look things up**: [WCAG criteria, techniques](https://hypothesi.github.io/a11ied/reference/wcag-data/), [test methods](https://hypothesi.github.io/a11ied/test-methods/), axe rules, and [ARIA patterns](https://hypothesi.github.io/a11ied/guides/patterns/), pinned from the W3C sources and included in the package, so lookups work offline.
- **Check while you build**: [axe scans](https://hypothesi.github.io/a11ied/guides/violations/), the accessibility tree, [screenshots at a viewport, zoom level, or focus stop](https://hypothesi.github.io/a11ied/guides/visual-checks/), [real screen reader sessions](https://hypothesi.github.io/a11ied/guides/screen-reader/) with VoiceOver and NVDA through Guidepup, and [TalkBack on Android](https://hypothesi.github.io/a11ied/guides/mobile/) over adb.
- **Audit**: run an [agent-driven WCAG audit](https://hypothesi.github.io/a11ied/guides/audit/) of a site, page, feature, or mobile app, with durable progress, parallel workers, a live dashboard, and a client-ready report.

## try it in the browser

- [Playground](https://hypothesi.github.io/a11ied/playground/): run the simulated screen reader on a test case or a practice page in your browser, and read the transcript of what it announced.
- [Screen reader compatibility](https://hypothesi.github.io/a11ied/compatibility/): search an ARIA role, attribute, or HTML element to see what each screen reader announces for it, by browser and operating system, from a11ied's recorded runs and W3C ARIA-AT reports. [`@a11ied/compat`](https://www.npmjs.com/package/@a11ied/compat) checks the same data from code.

## install

```sh
npx a11ied setup
```

Setup needs Node.js 24 or later. It offers to:

- install the `a1` command globally (also available as `a11ied`)
- add the a11ied skills and MCP server to your AI coding agents
- set up VoiceOver or NVDA

To use a11ied as a library or in tests, run `npm install a11ied` in your project.

```sh
a1 doctor     # check this machine and list the setup steps still needed
a1 setup      # connect AI agents, set up VoiceOver or NVDA, then re-check
a1 update     # install the latest version
a1 help-all   # every command and option in one listing
```

[Set up VoiceOver or NVDA](https://hypothesi.github.io/a11ied/guides/screen-reader/#setup) explains what `a1 setup` and `a1 doctor` do on each platform.

## look things up

```sh
a1 wcag 4.1.3                 # one criterion: techniques, failures, test method, next command
a1 wcag rule color-contrast   # an axe rule mapped back to its criteria and fixes
a1 pattern combobox           # the ARIA pattern: its keyboard and attribute tables
a1 search "focus visible"     # WCAG and ARIA Authoring Practices, ranked in one list
```

## check while you build

```sh
a1 check http://localhost:3000            # axe, the accessibility tree, and the criteria that apply
a1 axe http://localhost:3000 --level AA   # axe-core, filtered by WCAG level, criterion, or rule
a1 tree http://localhost:3000             # the accessibility tree
a1 capture http://localhost:3000 --viewport 320x640 --press "Tab*3" --out focus.png   # a PNG and the focused element
```

[Fix scan failures](https://hypothesi.github.io/a11ied/guides/violations/) explains the results.

## drive a screen reader

```sh
a1 sr start http://localhost:3000 --sr voiceover   # or nvda on Windows, or virtual anywhere
a1 sr next heading                                 # move by item, heading, landmark, form field, ...
a1 sr activate                                     # press the current control
a1 sr expect "dialog, Confirm payment"             # fail when the reader did not say it
a1 sr transcript                                   # everything the reader said, with timestamps
a1 sr stop
```

`--sr virtual` is the simulated screen reader, `@guidepup/virtual-screen-reader`. It runs on any machine and gives the same output every run, so use it for local development and CI. Confirm important results with VoiceOver or NVDA.

[Test with a screen reader](https://hypothesi.github.io/a11ied/guides/screen-reader/) covers sessions, and [Record a screen reader session](https://hypothesi.github.io/a11ied/guides/recording/) adds video.

## write screen reader tests

```js
import { queuedScreenReader } from 'a11ied/test';

await using sr = await queuedScreenReader({ url: 'http://localhost:3000/checkout' });

sr.goTo({ role: 'button', name: 'Pay' })
   .press('Enter')
   .expect.spoken('dialog, Confirm payment')
   .and.cursorOn({ role: 'button', name: 'Confirm' });
```

`a11ied/test` works under any test runner, and `a11ied/vitest` adds matchers and an `sr` fixture. See [Write screen reader tests](https://hypothesi.github.io/a11ied/guides/testing/), [Test with Vitest](https://hypothesi.github.io/a11ied/guides/vitest/), and [Run in CI](https://hypothesi.github.io/a11ied/guides/ci/).

## audit a site, page, or app

```sh
a1 audit init https://example.com --rule "Do not submit the contact form"
a1 audit discover            # add the site's pages to the audit
a1 audit scan                # automated checks on every page, in parallel
a1 audit next --worker w1    # each parallel agent claims a unit, tests it, and submits
a1 audit status              # progress at any time; a1 audit dashboard serves a live page
a1 audit report              # HTML, Markdown, and JSON
```

`a1` saves an audit in `.a11ied/audits/<id>/`, so it survives a crashed agent or a restart. The [audit guide](https://hypothesi.github.io/a11ied/guides/audit/) covers the workflow.

## AI agents

`a1 mcp` starts an MCP server with the same features as tools. The package includes two Agent Skills, exported as `a11ied/skills/*`: `a11ied` for checks during development and `a11ied-audit` for audits. [Set up an AI agent](https://hypothesi.github.io/a11ied/guides/agents/) shows how to add both, and the [MCP reference](https://hypothesi.github.io/a11ied/reference/mcp/) lists the tools.

## TypeScript API

```ts
import { listWcagCriteria, runAxe, startDriverSession, createDoctorReport } from 'a11ied';
```

The [API reference](https://hypothesi.github.io/a11ied/reference/api/) lists every export, including `a11ied/test`, `a11ied/vitest`, and `a11ied/browser`.

## license

MIT. Source, issues, and contributions: [github.com/hypothesi/a11ied](https://github.com/hypothesi/a11ied).
