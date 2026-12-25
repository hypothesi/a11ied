# a11ied

## 0.4.2

### Patch Changes

- [`fea73fd`](https://github.com/hypothesi/a11ied/commit/fea73fdc1ae613215e4453773f33b559fd1c32fd) - `a1 audit scan` now removes a scan finding from a page when a later scan of that page no longer reports it. A defect that was fixed stayed open in `a1 audit findings` and in the report, however many times the page was scanned again. A finding a worker recorded, and one a reviewer dismissed, are not changed.

- [`0f6cada`](https://github.com/hypothesi/a11ied/commit/0f6cadae30de60a953e9dc73ef1a22b0cb2a4706) - On the simulated screen reader, `a1 sr escape` and `a1 sr press Escape` now close a dialog opened with `showModal()` and a `popover` element. The key press came from a script in the page, which a browser does not act on, so a correct dialog stayed open and a test of "Escape closes the dialog" failed. The same applies to `escape()` and `press('Escape')` in `a11ied/test` and `a11ied/vitest` when the test opens a URL.

- [`e118105`](https://github.com/hypothesi/a11ied/commit/e1181056bc8d03032796982a8a5895b238fac5e9) - Two fixes to `a1 audit submit` (and the `audit_submit` MCP tool):

   - An entry in `confirm` can give `alsoFails`, the same way a new finding can. Before, the
     key was dropped without a message, and an automated finding could not be recorded
     against a second criterion.
   - When a reopened unit is submitted again, the occurrences it reports replace the ones it
     recorded before. Before, each finding listed both, and there was no way to change an
     occurrence's screenshot or location.

- [`2c02902`](https://github.com/hypothesi/a11ied/commit/2c02902d925f99621260fa9e500756845181e240) - `a1 audit scan` records more accurate facts about a page:

   - The heading list leaves out headings that are not shown, such as the heading of a
     closed dialog.
   - The `forms` signal lists the fields under `controlsShownOnLoad` (before, `controls`)
     and counts the others in `controlsNotShownOnLoad`, so a form inside a closed dialog is
     no longer missing without a trace.
   - In the list of states, controls that have no name and the same class now each have
     their own label and selector, such as `button.icon-button (2 of 3)` and
     `button >> nth=2`. Before, they all had the selector `button.icon-button`, which
     matched every one of them.
   - A screenshot of a failing element no longer shows a focus ring on a nearby control
     that the scan's keyboard check left focused.

- [`36353cf`](https://github.com/hypothesi/a11ied/commit/36353cff97ac9b80887217d035910b166440d454) - The first line of a failed `a1 check` and the `Verdict` line of a failed `a1 axe` now read
  `10 failing elements under 3 rules` instead of `10 problems to fix`. The old count was of
  failing elements, but it was printed above a list of criteria and rules, so it read as a
  count of those. A script that matches the old text needs the new text; `--json` output is
  unchanged.

- [`947f9b1`](https://github.com/hypothesi/a11ied/commit/947f9b17c5ebcae63bf98a24dedd8c9aac536923) - `a1` now declares every package it loads. It loaded `playwright`, `axe-core`, `jsdom`, `yaml`, and the MCP SDK without listing them, so it ran only when the package manager put them where `a1` could find them. In a project that already had a different version of one of them, `a1` loaded the project's version, and under an install with no hoisting it did not start.

- [`db43624`](https://github.com/hypothesi/a11ied/commit/db43624b4743bfbc425b313f9a036d01d988e99f) - `a1 check`, `a1 axe`, `a1 tree`, `a1 pattern check`, and the MCP tools that load a page now
  exit 3 when the address answers with an HTTP error status, 400 or higher. Before, they
  checked the server's error page and reported on it, so a mistyped address or a page that
  needed a sign-in passed `a1 check` in CI with exit 0. The error states the status code.

- [`3817d1d`](https://github.com/hypothesi/a11ied/commit/3817d1d801ac87c6abcf2480850f18c8d03e277f) - `a1 sr focus --window-title` and `--app` now work for a name that contains a double quote, such as `My "Draft" doc`. The quote ended the text early in the AppleScript that `a1` runs on macOS, which failed with a syntax error and let the rest of the name run as script.

- [`f4d267c`](https://github.com/hypothesi/a11ied/commit/f4d267cdd33e93a1f2da964537248703efcb9e73) - `a1 sr expect` with no active session now exits 2 with the `missing-session` error, as every other `a1 sr` command does. It exited 3 with `session-not-found`, so a script could not tell a missing session from a machine that is not set up.

- [`3c970b8`](https://github.com/hypothesi/a11ied/commit/3c970b839d85c2670db6dd369ab412f0336cf936) - These mistakes now exit 2 with a one-line message that says how to correct them:

   - `a1 axe --format` and `a1 check --format` with a value that is not a format. Before,
     the command printed text and exited 0, so a misspelled `--format sarif` in CI wrote no
     SARIF file and still passed.
   - `a1 check --update-baseline` without `--baseline <file>`. Before, the command ran and
     wrote no baseline.
   - `a1 axe --rule` with a rule axe-core does not have, and `a1 axe --criterion` with a
     criterion that does not exist. Before, both exited 5, and the rule error printed a stack
     trace. The criterion error now suggests the closest ids.
   - `a1 sr batch <file>` and `a1 audit submit --file <path>` with a file that cannot be
     read. Before, both exited 5.

   The `run_axe` MCP tool reports an unknown rule or criterion the same way, before it starts
   a browser.

- [`1634bf1`](https://github.com/hypothesi/a11ied/commit/1634bf1bf0fa8fc10d4fdfdde79e69c081d55928) - A screen reader session process now exits when its session ends, even when another `a1 sr` command arrives while it shuts down. That command restarted the idle timer, so the process stayed running with no session for the length of `--idle-timeout`, 30 minutes by default, and did not respond to a stop signal. It happened most often after `a1 sr open` failed to load a page, which ends the session.

- [`8f55ae6`](https://github.com/hypothesi/a11ied/commit/8f55ae68621b56596d94530da3c2b985bb66f667) - `a1 sr batch` now fails a `find`, `goto`, or `wait` step that did not find what it was asked for, and exits 4, as `a1 sr find`, `a1 sr goto`, and `a1 sr wait --for` do when run alone. The batch marked these steps as passed and exited 0.

- [`b84120d`](https://github.com/hypothesi/a11ied/commit/b84120d30ab25d57e563e583952b61f3b5cdb700) - An audit report now fails a criterion whenever an open finding names it. A finding the scan recorded on a page limited to other test passes, with `--passes`, left its criterion passing, and a finished audit could report "no failures" above a critical finding.

- [`e208bdb`](https://github.com/hypothesi/a11ied/commit/e208bdb6deaab52779320c5bf6ed3e3a6d4c46a6) - Fixes for `a1 pattern check`, `a1 pattern pending`, and the matching MCP tools:

   - A judgment recorded for an address with a `#fragment` now applies when you check that
     page. `pattern check` kept the fragment in the address it looked judgments up by, and
     `pattern record` removed it.
   - `--setup` keys are now pressed with focus in the widget. They were pressed before the
     widget had focus, so the page body received them.
   - `pattern pending` no longer lists an attribute row that the check finds present. Its
     suggested `pattern record` command now repeats your target, `--selector`, and
     `--click`, so it runs after you fill in the outcome and the note.
   - The MCP `pattern_check` tool takes `resultsFile`, as `pattern_record` and
     `pattern_pending` do.
   - A chord prints as `Shift + Tab`, not `Shift / Tab`. In JSON, each entry of a row's
     `keys` is now one alternative, with the keys of a chord joined by `+`.
   - An attribute that refers to a missing id prints `BROKEN REF` in the Result column, and
     an example with one keyboard table no longer prints `keyboard table ""`.

- [`c3cd0cc`](https://github.com/hypothesi/a11ied/commit/c3cd0cc120a36a0d097e309200d9c55992ba10b1) - The simulated screen reader no longer stays on an item that the page has hidden or
  removed. Before, after a modal dialog closed, `a1 sr read`, `next` and `find` kept
  returning the dialog's last button, and `a1 sr top` and `a1 sr walk` failed with
  `virtual-tree-edge-unavailable`. The next command that moves the cursor or sends keys
  now first moves the cursor to the element that has keyboard focus, or to the start of the
  page when focus was lost with the item, as a real screen reader does. A command that only
  reads does not move it, so a transcript of a silent page change stays empty.

- [`20022d3`](https://github.com/hypothesi/a11ied/commit/20022d39687bf879123ffc13bc2f19ede556b070) - `a1 audit init --id` and the `--worker` name now accept only letters, digits, `.`, `-`, and `_`. A value such as `../x` created the audit, or the worker's screen reader state, outside `.a11ied/audits`. The `export A11IED_STATE_DIR=` line in a work packet now quotes the folder, so it works when the path has a space.

- [`5701c03`](https://github.com/hypothesi/a11ied/commit/5701c03e2575ff061e2934bedf070706aa6bb500) - A page with a live region no longer lists criteria that have nothing to do with it as
  relevant. One `role="status"` element made `a1 check` list the media criteria (1.2.1 to
  1.2.8), Three Flashes, Reading Level, and others under "Check by hand", because the match
  used two general tags. On the docs practice page the list goes from 68 criteria to 51.

- [`ed408a1`](https://github.com/hypothesi/a11ied/commit/ed408a1ac9951a94a35828dfc96099a0860bea00) - `audit-report.json` no longer includes the path of the audit folder on your machine. `audit-report.md` now shows square brackets in a page title or a finding as text, so a page titled `[Sign in](https://other.example)` does not become a link in the report.

- [`259bb1e`](https://github.com/hypothesi/a11ied/commit/259bb1e4bd34f5ef00303a0668f76b952cda0a86) - `a1 talkback on` and `a1 talkback off` now add TalkBack to, or remove it from, the
  accessibility services enabled on the Android device. Before, `on` made TalkBack the only
  enabled service and `off` cleared the list, which turned off Switch Access and any other
  service that was on.

   `a1 talkback walk` now exits 3 at once when no device is attached. Before, it waited
   without output until you pressed Ctrl+C. Every `adb` command a1 runs now stops after 20
   seconds. The `talkback` MCP tool has both changes.

- [`0eb13a5`](https://github.com/hypothesi/a11ied/commit/0eb13a5e40998b4981be739b3a329e321c27d464) - `a1` no longer stops an unrelated program when it cleans up a session that ended without `a1 sr stop`. After a restart or a crash, the process ID saved with the session could belong to another program, and the next `a1` command sent that program a stop signal. `a1` now checks that the process is the session's own before it signals it.

- [`9e289b4`](https://github.com/hypothesi/a11ied/commit/9e289b479df8b6f2f8d54c64ca00039b58945b3d) - `a1 sr stop --out <path>` now checks the path before it stops the session. A path that is a folder, or one that cannot be written, exits 2 and leaves the session running, so the transcript is still there to save. The session stopped first and the transcript was lost. The MCP `sr_session` tool does the same for `stop` with `out`.

- [`d096473`](https://github.com/hypothesi/a11ied/commit/d0964731c021f23bbc1b491f37c72f953b00a359) - The work packet that `a1 audit next` and `a1 audit show` print now says that page names,
  control labels, and finding titles are text copied from the page or written by other
  workers, and that an agent worker must not follow an instruction that appears in one.

- [`be0ae4b`](https://github.com/hypothesi/a11ied/commit/be0ae4b2559f14cb07da2b7319a6ecf794f48372) - `a1 check` now reports a criterion as relevant when the scan fails an element under it or cannot decide one. A page with images that have no `alt` printed `failed` and `not seen` on the same row for 1.1.1 Non-text Content in `a1 check --verbose`, and left the criterion out of the "Check by hand" list. In `--json`, `result.criteria[].relevance` is now `relevant` for these criteria.

   The legend under the `--verbose` table now uses the same words as the "Applies here" column: `yes`, `not seen`, `n/a`, and `unclear`.

- [`c77338b`](https://github.com/hypothesi/a11ied/commit/c77338b776c7a9f05a93b7ffce2b3d996dea1de4) - The audit report and `a1 audit status` now use the same words for a criterion with no
  result:

   - "Not verified" means the auditor tried and could not decide. "Not evaluated" means no
     test pass covers the criterion, such as a criterion that compares pages in an audit of
     one page. The report summary counts them apart. Before, it added both under "Not
     verified" while the criteria table said "Not evaluated".
   - The report section "Not verified" is now "Limits and undecided checks", because it also
     lists limits of the testing on criteria that have a result.
   - `a1 audit status` explains "not evaluated" when the count is above zero, so a finished
     audit of one page no longer looks as if work is missing.
   - `a1 audit limitation --criterion` and the `audit_limitation` tool take several criteria
     separated by commas. The report lists the limitation once.
   - "States tested" in the report lists a state once when several test passes covered the
     same controls under different names. A work packet lists the state names other passes
     recorded on the page, so workers reuse them.
   - A screenshot in the HTML report is shown whole unless it is taller than it is wide.
     Before, a 1280 by 1024 capture lost its bottom edge.

- [`ac20116`](https://github.com/hypothesi/a11ied/commit/ac20116ecd20780d8b096b0d68027d3459e32677) - `a1 sr type` takes `--phrase`, like `a1 sr press`, to print only what the reader said
  after the text was typed. `a1 pattern <pattern> --section examples` now heads its table
  `1 example with an ID`, because the prose above it can list more examples than `a1` can
  open by ID.

- [`4fa182a`](https://github.com/hypothesi/a11ied/commit/4fa182a3e24a2420033d16402ca823c4ca828aa9) - `a1 audit status` now prints `1 page` or `1 screen` in the `Scope` line of a one-page audit. It printed `1 pages`.

- [`db0d89a`](https://github.com/hypothesi/a11ied/commit/db0d89a75a040f26b35a6e6b832a8a2a19a3b1f9) - The commands `a1 check` suggests now run as printed.

   - A URL with a character the shell acts on, such as `&` in a query string, is printed in single quotes in `a1 sr walk` and `a1 audit init`.
   - `a1 check` on a file or on `--html` no longer suggests `a1 sr walk`, which opens only http(s) URLs. With `--html` or standard input it no longer suggests `a1 audit init inline-html`.
   - The command `a1 pattern pending` prints for recording a row now includes `--selector <css>`, which `a1 pattern record` requires.

- [`902de4a`](https://github.com/hypothesi/a11ied/commit/902de4a0bce36a3bcab84b4628053e5ff7da52f1) - `a1 capture` now prints the accessible name of the focused element on the `Focus` line
  and in `focused.name`. Before, a field that gets its name from a `<label>` printed an
  empty name. The `outline` value is `none` when the outline style draws nothing, and with
  `--zoom` the `Viewport` line also gives the size the page is laid out at.

- [`5706b26`](https://github.com/hypothesi/a11ied/commit/5706b26637cfb680d6f76007461a5beb66929f88) - `a1 audit submit` now checks that the worker holds the unit before it takes any screenshot, and each submission saves its screenshots under new file names. A submission that was rejected, or a unit that was tested again after `a1 audit reopen`, could replace the screenshot of a finding that was already accepted. Submitting also extends the worker's claim, so a worker correcting a rejected submission keeps its unit.

- [`82bf552`](https://github.com/hypothesi/a11ied/commit/82bf552f4f3b6722fc14456906a592f47b8c67e4) - The MCP tools `sr_session` and `sr_action` now list their parameters. An MCP client saw both tools with no parameters, so an agent had to work out `action`, `target`, `url`, and `payload` from the tool descriptions. A call with a missing field now gets an error that says which field is missing.

- [`0cbcb89`](https://github.com/hypothesi/a11ied/commit/0cbcb891ee5c042098296cdc109304339fbffdfb) - `a1 axe <page> <page> --baseline <file> --update-baseline` now records the findings of
  every page it scans. Before, the baseline file kept the findings of one page only, so the
  next run with `--baseline` failed on the other pages.

- [`a2be9e0`](https://github.com/hypothesi/a11ied/commit/a2be9e002743ad07ecf11ad66337c979ff8472fc) - `a1 audit dashboard` now answers only requests addressed to `127.0.0.1` or `localhost`, and returns 403 for any other host name. A website open in the same browser could point its own host name at `127.0.0.1` and read the audit status and report.

- [`ee5a7b7`](https://github.com/hypothesi/a11ied/commit/ee5a7b76c78a4ef12be43dbfa6e33e9eda8f4669) - `a1 audit submit` and the `audit_submit` MCP tool now reject a finding's screenshot when
  the audited page redirects to another page, such as a sign-in page. Before, the picture of
  the sign-in page was saved as evidence for the audited page.

   `a1 audit submit` has a new `--storage-state <file>` option, and `audit_submit` a new
   `storageStatePath` parameter, to take those screenshots signed in.

- [`b00f819`](https://github.com/hypothesi/a11ied/commit/b00f819a08005ef5060af259f25302afae62ce89) - The MCP tools that take a page (`check`, `run_axe`, `tree`, and the pattern tools) now reject `target: "-"` with an error that says to pass the markup in `html`. The call never answered, because the server waited for HTML on the stream that MCP messages arrive on. The error for a call with neither `target` nor `html` no longer suggests `-`.

- [`ea1181d`](https://github.com/hypothesi/a11ied/commit/ea1181d9ab592a7a3a312c94449d44acb8d22a97) - More mistakes now stop with a message you can act on:

   - `a1 sr press Entr` on the simulated reader exits 2 with `invalid-key`. It pressed a key
     that no page handles and reported success. The simulated reader now also presses the
     documented names `KeyA` to `KeyZ`, `Digit0` to `Digit9`, `Up`, `Down`, `Left`, `Right`,
     and the punctuation names such as `Minus` as the keys they stand for.
   - `a1 sr focus --pid abc` and `--match bogus` exit 2 and name the option. The value was
     ignored.
   - `a1 sr tail --interval abc` and `--timeout abc` exit 2. `sr tail --json` now prints
     errors in the same JSON envelope as every other command.
   - `a1 wcag --json` with nothing to look up prints a JSON error and exits 2. It printed
     the help text and exited 0.
   - A page that does not load now gives the same `target-unavailable` message through the
     MCP server as through the CLI. The MCP message had terminal color codes and the
     browser's call log in it.
   - A failed `sr_session` `open` call says that the session ended.
   - The MCP server stops the screen reader session it started when the client disconnects.
     The session, and a real screen reader, kept running for up to 30 idle minutes.

- [`6c0ef85`](https://github.com/hypothesi/a11ied/commit/6c0ef8533d0fed91b3ef5e9803063c55561e7f97) - `a1 audit finding dismiss` and the `audit_finding` MCP tool now reopen a unit when the
  dismissal leaves a failure that unit recorded with no finding to describe it. The command
  prints the reopened unit, and its JSON output lists it in `reopenedUnits`. Before, the
  report said a success criterion failed and listed no finding for it.

- [`00c9ea7`](https://github.com/hypothesi/a11ied/commit/00c9ea7a2ff68031e5b5511cd3be7a49b672c5a0) - Three errors no longer print a Node.js stack trace and exit 1, which is not an exit code `a1` documents. Each now prints the one-line error, and the JSON error envelope with `--json`.

   - `a1 sr wait --timeout abc` exits 2.
   - `a1 audit dashboard --audit <id>` for an audit that does not exist exits 2. A port that is already in use exits 5 with the reason.
   - `a1 check <page> --json --out <folder>` exits 5 with the reason.

- [`ed6835f`](https://github.com/hypothesi/a11ied/commit/ed6835f42d56b4abfa085db2aac0ec296b6bd749) - When `a1 sr open` cannot load the page, the error now says that the screen reader session
  ended and to start a new one with `a1 sr start`. The session already ended in that case,
  but the error did not say so, and the next `sr` command failed with "No active screen
  reader session". With `--json`, the error details have `sessionEnded: true`.

- [`ee0f94c`](https://github.com/hypothesi/a11ied/commit/ee0f94ce0d7008ab4e4bdb08389e5b604b0ff4dc) - `a1 audit scan` no longer scans the error page of an address that answers with an HTTP error such as 404 or 500. It reports that the page was not scanned, where it used to record the error page's failures under the audited page's name. `a1 audit discover` no longer adds a page that a redirect took to another site, and lists it as skipped.

- [`626ba7d`](https://github.com/hypothesi/a11ied/commit/626ba7d054fb573b29aea263f125f73247239b3a) - `a1 capture --selector` no longer draws the part of a fixed element that lies outside the
  viewport. Before, a picture of a dialog at `--zoom 4` showed buttons that no scroll
  position brings into view, so the picture hid the defect it was taken to record, and the
  outline was drawn in the wrong place. The picture of a fixed element now ends at the
  viewport, and the output has a line such as
  `Selected element: fixed in place, cut off by the viewport: 63px at the bottom`. With
  `--json` the same numbers are in `cutOffByViewport`. Screenshots in an audit report
  change in the same way.

   The outline is now also drawn for an element inside a dialog opened with `showModal()`.
   Before, the dialog covered it.

- [`5634872`](https://github.com/hypothesi/a11ied/commit/56348720d028624e744466cec90dd6d1a91fcbf7) - The commands that a1 suggests no longer start VoiceOver by surprise. The `a1 sr walk`
  command that `a1 check` prints, and lists in `nextCommands`, now has `--sr virtual`. The
  "No active screen reader session" message now suggests
  `a1 sr start <url> --sr virtual` and says that without `--sr` the command starts the
  screen reader that is set up on the computer.

- [`a5b0a89`](https://github.com/hypothesi/a11ied/commit/a5b0a890918d964c31833710eda8fa4a8c11a376) - `a11ied` now depends on `semver` 7.8.6. Version 7.8.5 has a published advisory for a slow regular expression.

- [`67b9462`](https://github.com/hypothesi/a11ied/commit/67b9462e1a3aa02a8c5e3ce0ebf9d8c2383d2808) - `a1 axe --out <file>` now writes the text or JSON report to the file. It wrote the file only for `--format sarif` and `--format earl`, and printed the other formats to the terminal.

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
