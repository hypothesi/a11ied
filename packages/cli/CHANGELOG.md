# a11ied

## 0.4.1

### Patch Changes

- [#13](https://github.com/hypothesi/a11ied/pull/13) [`5ac6c72`](https://github.com/hypothesi/a11ied/commit/5ac6c728bbe6b048d3111dc19d3166861f7c35ee) - The `a11ied` Agent Skill no longer gives agents an `a1 pattern pending` command that fails. The example now includes the `--selector` option the command requires. The skill also no longer says that `a1 sr stop` prints the transcript or that `a1 doctor` reports a stale session, and its command cheat sheet lists `a1 capture` and `a1 wcag understanding`.

- [`162fa57`](https://github.com/hypothesi/a11ied/commit/162fa5753429b715aa7f9a373e815b7e90a753ca) - The `a11ied` and `a11ied-audit` Agent Skills now tell agents to ask you before the first download when `a1` is not installed, and run `npx -y a11ied@<version>` with the exact released version instead of the latest release.

- [`3fb47c0`](https://github.com/hypothesi/a11ied/commit/3fb47c0391114a69fbf9c530c8e7c8fe0167265a) - When `a1 sr start` fails and cannot confirm cleanup, the error now says why startup and cleanup failed instead of only telling you to run `a1 sr stop`.

## 0.4.0

### Minor Changes

- [`be73588`](https://github.com/hypothesi/a11ied/commit/be73588c14e91e3a8cd761111dbe554910574f76) - An unknown command or option, a missing argument, or a missing required option now exits
  with code 2, the usage error code, instead of 1. With `--json`, these errors also print
  the error envelope to standard output, with codes such as `unknown-option` and
  `missing-argument`. A command line that names no known command reports the family `a1`.

- [`c7bda84`](https://github.com/hypothesi/a11ied/commit/c7bda8402446f6f59bdecd6015a49bc32a2c85a9) - The success criteria card on `a1 audit dashboard` now names the failing criteria, such as "Failing: 1.1.1, 1.4.3", under the count.

- [`48b73ee`](https://github.com/hypothesi/a11ied/commit/48b73ee7fdd495ab9f57a34f96d16feb30ff551d) - `a1 wcag` and `a1 pattern` now suggest what a mistyped lookup meant. `a1 wcag 1.4.33`
  asks "Did you mean 1.4.3 Contrast (Minimum), or 1.4.13 Content on Hover or Focus?", and
  `a1 pattern buton` suggests `button`. A criterion id typed without dots, such as `143`,
  and a slug with a typo also find their criterion. With `--json`, the ids are in
  `errors[0].details.suggestions`.

- [`8a93be8`](https://github.com/hypothesi/a11ied/commit/8a93be89408088c8409cd244b895432cf7f28e0b) - A lookup that finds nothing now reports what was missing in its error code. `a1 wcag rule
  <id>` fails with `axe-rule-not-found` and `a1 wcag <technique id>` with
  `technique-not-found`, where both used to say `criterion-not-found`. A missing
  Understanding document reports `understanding-not-found`.

- [`df1a864`](https://github.com/hypothesi/a11ied/commit/df1a86475f240d8c28f3ff13fa86c5d63f8f73fd) - The HTML and Markdown audit reports from `a1 audit report` start with a table of contents
  that links to each section and to each finding, grouped by severity. On a wide screen the
  HTML contents stay in view beside the report while it scrolls.

- [`65afa10`](https://github.com/hypothesi/a11ied/commit/65afa10fd08f3b9ce1f58e31fe31de8e65519e71) - When a finding occurs at the same location on several pages, such as a shared header, the
  HTML and Markdown audit reports state the location once and list the pages. The HTML
  report shows the first page's screenshot and keeps the others in a list that expands.
  Every page and screenshot is still listed. Each finding in the JSON report has a new
  `places` list with its occurrences grouped by location.

### Patch Changes

- [`943b390`](https://github.com/hypothesi/a11ied/commit/943b390c4113b9ceec6ea7f4ab5730af71300d18) - Audit activity messages, work packets, and rejected submissions now use correct singular and plural forms, such as "1 finding" and "2 problems", instead of "finding(s)". This shows in `a1 audit status`, `a1 audit dashboard`, `a1 audit next`, and `a1 audit submit`.

- [`d17bedf`](https://github.com/hypothesi/a11ied/commit/d17bedfc71dbe69edffc9b8e66da906f56240d60) - `a1 sr batch --continue` now reports each step's own result after a step times out. Before, every step after the timeout got the reply meant for the step before it.

- [`092ff1f`](https://github.com/hypothesi/a11ied/commit/092ff1fb9b27fbf7d68735ff24d3447ee2f9d06d) - `a1 audit next`, `a1 audit scan`, `a1 audit report`, and the scan's activity log now use correct singular and plural forms, such as "1 automated finding" instead of "1 automated finding(s)".

- [`a1b5f5b`](https://github.com/hypothesi/a11ied/commit/a1b5f5b674186f6644e5c4752f50b8f3c6a463e8) - `a1 audit status` no longer counts expired claims as work in progress. It reports them separately and lists them under "Expired claims" with how long ago each expired, instead of showing a negative time left under "Active workers".

- [`79788c2`](https://github.com/hypothesi/a11ied/commit/79788c242a1c69df6d67967f31deec35db299185) - Command line errors such as an unknown option now start with a capital letter, both in
  the text on standard error (`Error: Unknown option '--levl'`) and in the `--json` error
  message.

- [`cb03854`](https://github.com/hypothesi/a11ied/commit/cb03854f4f05cd40bf70f76ebaef296a3b4778a6) - Screen readers now hear when the `a1 audit dashboard` page loses its connection to the server and when it reconnects, once for each change. Before, the page only showed this as text, so a screen reader user could keep reading progress that had stopped updating.

- [`504f1ab`](https://github.com/hypothesi/a11ied/commit/504f1ab092b27fd61052027f07e8a8041f4fbf47) - `a1 audit dashboard` now shows "Claim expired" in the progress table for a unit whose worker stopped extending its claim, instead of "Working". The workers table explains that the unit goes back to the queue the next time a worker asks for work.

- [`9cf4215`](https://github.com/hypothesi/a11ied/commit/9cf4215837e19f4cb3cd360199b70442c931c7d5) - `a1 audit dashboard` no longer counts a worker whose claim expired as working. The "Work units" legend shows expired claims as their own count, "Active workers" counts only workers whose claim is current, and expired claims are listed under their own heading. The time-left estimate is now based on the active workers only.

- [`96790f8`](https://github.com/hypothesi/a11ied/commit/96790f8908853701073a72aaf559f75953ba74ff) - The findings table on `a1 audit dashboard` now lists the pages each finding is open on, such as "P3, P4", instead of only a page count, so each finding can be matched to rows in the progress table.

- [`d5cb57a`](https://github.com/hypothesi/a11ied/commit/d5cb57a11851baaf69eb1546ab8c4ad0a5f13990) - The live page from `a1 audit dashboard` no longer moves keyboard focus to the top of the page when it updates. A focused finding link stays focused when the findings table changes, and when that finding is dismissed, focus moves to the table's heading.

- [`9b8ca00`](https://github.com/hypothesi/a11ied/commit/9b8ca00033f8e23480f9ee1efdb5ec59a073203f) - `a1 audit dashboard --port` now rejects a value that is not a port number from 1 to 65535
  with a usage error (exit code 2). Before, a value such as `abc` started the server on a
  random port.

- [`a82b338`](https://github.com/hypothesi/a11ied/commit/a82b3389cf804c17e641af441bf99558250f685d) - `a1 audit discover` and the `audit_discover` MCP tool now close their browser when the storage state file cannot be loaded. Before, each failed run left a Chromium process running.

- [`6d3b352`](https://github.com/hypothesi/a11ied/commit/6d3b3526c0be614100d53bf6a969f1f5593fc30a) - The `--help`, `--version`, and `help [command]` lines in every `a1` help page now start
  with a capital letter and end with a period, like every other option.

- [`239bffc`](https://github.com/hypothesi/a11ied/commit/239bffce35c8d76247d0aeaaf3ab05d0fed0ff6d) - Option values that are not allowed now stop the command with a usage error (exit code 2)
  that says what to pass. `a1 search --kind`, `a1 check --fail-on` and `--level`,
  `a1 audit` `--platform`, `--level`, `--kind`, and `--severity`, and
  `a1 pattern record --outcome` and `--mode` list the allowed values instead of printing a
  stack trace. `--timeout` on `a1 axe`, `a1 tree`, `a1 check`, and `a1 capture`,
  `a1 search --limit`, `a1 audit log --limit`, `a1 capture --zoom`, and
  `a1 sr transcript --after-index` reject a value that is not a number instead of ignoring
  it.

- [`0526490`](https://github.com/hypothesi/a11ied/commit/05264904eeef64952f623d52ad45cdb8b4b59f38) - `a1 axe`, `a1 check`, `a1 tree`, `a1 pattern check`, and `a1 sr start` explain a page they
  cannot load. A host typed without a scheme, such as `a1 axe example.com`, now fails with
  exit code 2 and suggests `https://example.com`, and a missing file says so instead of
  printing a browser error about a `file://` URL. A server that is not running now reports
  `target-unavailable` with exit code 3 instead of `internal-error` with exit code 5, and
  error messages no longer include Playwright's call log or terminal color codes.

- [`3812631`](https://github.com/hypothesi/a11ied/commit/3812631f798bcdb8210b94d7c43158feefb7122b) - The Markdown audit report from `a1 audit report` now links to its screenshots with paths
  that work from the report folder, links each finding ID in its tables to the finding, and
  shows selectors as code. Markup written in a finding, such as `<label>`, is no longer
  hidden when the Markdown is viewed on GitHub. `renderMarkdownReport` takes an optional
  `linkEvidence` function.

- [`f4405e0`](https://github.com/hypothesi/a11ied/commit/f4405e0ac8afa7279f6a65659c242d00d9471f5c) - The HTML audit report from `a1 audit report` now has a meta description with the standard and the result, so a shared or indexed report shows a useful summary.

- [`08e57eb`](https://github.com/hypothesi/a11ied/commit/08e57eb5c14e7cdf4e3e15da46e7004c0f24ca33) - The audit report from `a1 audit report` keeps checks that could not be done apart from
  work that is not finished. The summary counts "Not verified" and "Not finished" criteria
  separately, and the "Not verified" section lists limits of the testing, checks that could
  not be completed, unfinished or blocked work, and criteria no page covers under their own
  headings. A criterion with work left shows "Not finished" instead of "In progress". Each
  item in the JSON report's `gaps` list has a `kind` field.

- [`f560be4`](https://github.com/hypothesi/a11ied/commit/f560be4d242944fb4c29e4c6273ee67853e1d6a7) - A printed or PDF copy of the HTML audit report no longer starts each finding on a new
  page and no longer prints the screenshot viewer's buttons. Check notes inside closed
  sections are printed, and wide tables print in full instead of being cut off.

- [`f53aee0`](https://github.com/hypothesi/a11ied/commit/f53aee0607e98605f4a153fe18c19e43ae3e2211) - Tables in the HTML audit report from `a1 audit report` stay readable on a phone. A table
  wider than the screen scrolls sideways, and keyboard users can focus it to scroll it,
  instead of breaking each word of an issue title across several lines.

- [`6117a56`](https://github.com/hypothesi/a11ied/commit/6117a566f5147376510e056b370c7d83b5bebb4a) - `a1 search` now finds W3C techniques, failures, and axe rules. `--kind technique`,
  `--kind failure`, and `--kind axe-rule` used to return nothing. An exact id such as
  `a1 search G18` or `a1 search color-contrast` lists that entry first, and `--kind` no
  longer drops matches that ranked below the limit in another kind. The MCP search tool
  returns the same rows.

- [`6ef9e1c`](https://github.com/hypothesi/a11ied/commit/6ef9e1c1600c1fa16f319c0a5f2423d8897f7eeb) - The MCP server now opens a new browser when the one its page tools share crashes or is closed. Before, every later page tool call failed with "Target page, context or browser has been closed" until the server restarted.

- [`617ab92`](https://github.com/hypothesi/a11ied/commit/617ab92dcbeffc9f80c076bdd4453a31c1b92724) - `a1 sr stop` now returns after the session's background process has exited. A script that
  removes the state directory or starts the next session right after `a1 sr stop` no longer
  races the old session's cleanup.

- [`c3c443d`](https://github.com/hypothesi/a11ied/commit/c3c443d531478140aa3ab901acbe79fd4756cdb0) - `a1 sr elements`, `a1 sr goto`, `a1 sr read-all`, and the matching test API calls such as
  `sr.elements('control')` no longer return a cut-off list on the simulated reader. Each
  jump to the next element walks the page item by item, and the old time limit allowed
  50 ms per element. A page with many items between controls, or a busy CI machine,
  returned only the first few. Loops on the simulated reader now get at least 30 seconds.

## 0.3.1

### Patch Changes

- [`70ab99a`](https://github.com/hypothesi/a11ied/commit/70ab99ae2de3d4969ed584c880e07d67a6096ecd) - Claude Code, Codex, GitHub Copilot CLI, Gemini CLI, and Antigravity can install the a11ied skills and MCP server together as a plugin. In Claude Code, run `claude plugin marketplace add hypothesi/a11ied`, then `claude plugin install a11ied@a11ied`; the [agent setup guide](https://hypothesi.github.io/a11ied/guides/agents/#plugin) has the commands for the others. The MCP server is also listed in the MCP Registry as `io.github.hypothesi/a11ied`.

- [`4759c10`](https://github.com/hypothesi/a11ied/commit/4759c10985bbaea03d7ed8abc4b61409cd589a29) - EARL reports from `a1 axe --format earl` and `a1 check` now name the a11ied release that made them with a working link, such as `https://github.com/hypothesi/a11ied/releases/tag/v0.3.0`. The `assertedBy` link used to point to a page that does not exist.

## 0.3.0

### Minor Changes

- [`68ddb7a`](https://github.com/hypothesi/a11ied/commit/68ddb7ac19cbcc9b33af06f47e47f6111c559176) - `npx a11ied setup` now offers to install `a1` globally, and to add the a11ied skills and MCP server to the AI coding agents it finds, with a checkbox for each. It also asks before it changes system settings for VoiceOver or NVDA. `--yes` accepts every step.

   The new `a1 update` command installs the latest version, and `a1`, `a1 --help`, `a1 doctor`, and the audit dashboard show a short notice when one is available. Set `NO_UPDATE_NOTIFIER` to turn the notice off.

### Patch Changes

- [`c87481d`](https://github.com/hypothesi/a11ied/commit/c87481df8bb1de5a585114c12810a35cf7633c42) - `a1 --version`, the `version` field of `--json` output, the version in `a1 doctor`, and the version the MCP server reports now match the installed version. They reported 0.1.0 in every release.

- [`45fd1e1`](https://github.com/hypothesi/a11ied/commit/45fd1e1b1f68844b60e19907646cc4181365346e) - `a1` commands start about three times faster. `a1 sr next` and the other session commands went from about 0.6 seconds to 0.2 seconds, because the CLI now loads Playwright, jsdom, axe-core, and pngjs only when a command uses them.

## 0.2.0

### Minor Changes

- [`d94a31b`](https://github.com/hypothesi/a11ied/commit/d94a31b24f04e4be62214b286d215a19d0f10fa9) - `a1 audit dashboard` has a new layout: a status badge, one bar for done, working, blocked,
  and queued units, findings by severity, criteria by result, and done counts per page and
  per test pass. It updates in place every five seconds instead of reloading, so selected
  text, focus, and scroll position are kept, and **Pause updates** stops it. When the server
  stops, the page keeps the last update on screen and says the connection was lost. The
  `a11ied-audit` skill now tells the agent to offer the dashboard when a person is in the
  conversation, start it in the background, and give them its address.

- [`9c131f8`](https://github.com/hypothesi/a11ied/commit/9c131f82be606281c9a711da7bd3843af12c3fc7) - Audit findings now say why they fail. A new finding needs a `reason` for its criterion, and
  each `alsoFails` entry is `{"criterion", "reason"}` instead of a criterion id. The report
  shows the reasons under "Why it fails". A worker that confirms an automated finding must
  describe it in the new `confirm` list of the submission, or dismiss it, so the report no
  longer repeats axe-core's rule text. `a1 audit finding update --reason "<criterion>=<text>"`
  and the `reasons` argument of `audit_finding` edit a reason. A note that refers to another
  page is rejected. The worker guide and work packet explain how to write notes and findings
  in plain, concrete language.

## 0.1.1

### Patch Changes

- [`5a27be9`](https://github.com/hypothesi/a11ied/commit/5a27be9d2e55cfd5a960d88c4a3d07186fdfa273) - `a1 doctor` now says how to fix a missing ffmpeg for Windows recording. When npm skipped
  the `ffmpeg-static` install script, for example with `--ignore-scripts`, the check names
  `npm approve-scripts ffmpeg-static` and `npm rebuild ffmpeg-static`.

## 0.1.0

First release.

- `a1 sr` drives VoiceOver on macOS, NVDA on Windows, or a simulated screen reader on any
  host. A session opens a page, moves through it by item, heading, landmark, form field,
  or other element kind, types and activates controls, and records every phrase the
  reader speaks. `sr expect` and `sr wait` fail a script when an announcement is missing.
- `a1 check` scans one page during development and lists what to fix. `a1 axe` runs
  axe-core against one or more pages, filtered by WCAG criterion, level, or rule. `a1
  tree` prints a page's accessibility tree, and `a1 capture` screenshots a page at a
  viewport, zoom level, focus stop, or opened state.
- `a1 audit` tracks a WCAG audit of a site, page, or app that AI agents carry out: work
  units, findings, progress, and an HTML or JSON report.
- `a1 wcag`, `a1 pattern`, and `a1 search` look up WCAG 2.2 criteria, techniques, axe
  rules, W3C guidance, and ARIA patterns from data shipped with the package, so lookups
  work offline.
- `a1 talkback` turns TalkBack on or off on an Android device and records what it says.
- `a1 doctor` checks the browser and screen reader setup, and `a1 setup` installs what
  the screen readers need.
- `a1 mcp` serves the same features as tools for AI agents over the Model Context
  Protocol.
- `a11ied/test` and `a11ied/vitest` script screen reader sessions from tests, with
  assertions on what was spoken and where the cursor is. `a11ied/browser` runs the
  simulated reader inside Vitest browser mode.
- The `a11ied` and `a11ied-audit` Agent Skills ship in the package under `skills/`.
