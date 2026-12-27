# a11ied plugin

Accessibility testing for AI coding agents. The plugin adds two skills and the a11ied MCP
server, so an agent can check a component or page while it builds and run a full WCAG
audit with a report.

- **`a11ied` skill**: checks a component or page during development. It runs axe scans,
  reads the accessibility tree, looks up WCAG criteria and ARIA patterns, and drives
  VoiceOver, NVDA, TalkBack, or a simulated screen reader.
- **`a11ied-audit` skill**: runs a WCAG audit of a site, page, feature, or mobile app,
  from scoping to an HTML, Markdown, and JSON report. Progress is saved to disk, so an
  audit survives a restart.
- **MCP server**: the same tools as the `a1` command, for agents that call tools instead
  of running commands.

The [a11ied docs](https://hypothesi.github.io/a11ied/) cover every command, and
[Set up an AI agent](https://hypothesi.github.io/a11ied/guides/agents/) covers the
skills and MCP tools.

## Install

In Claude Code:

```sh
claude plugin marketplace add hypothesi/a11ied
claude plugin install a11ied@a11ied
```

The [agent guide](https://hypothesi.github.io/a11ied/guides/agents/#plugin) has the
commands for Codex, GitHub Copilot CLI, Gemini CLI, and Antigravity.

The plugin needs:

- Node.js 24 or later
- for scans, a Chromium-based browser already installed on the computer, such as Chrome
  or Edge
- for a real screen reader session, VoiceOver on macOS, NVDA on Windows, or an Android
  device with TalkBack connected over adb

The simulated screen reader needs only Node.js and the browser. Run `npx a11ied setup` to
set up VoiceOver or NVDA.

## What it runs and what it sends

The MCP server starts with `npx -y a11ied@<version> mcp`, which downloads the
[`a11ied` package](https://www.npmjs.com/package/a11ied) from the npm registry the first
time it runs. Everything else runs on the computer:

- A scan or screen reader session opens only the URL or file that you or the agent give
  it, the same as opening it in a browser.
- An audit saves its progress, screenshots, and report in `.a11ied/` in the project.
- `a1 update` asks the npm registry for the latest version. Some `a1` commands also
  check it in the background, at most once a day, and print a notice when a newer
  version is out. Set `NO_UPDATE_NOTIFIER=1` to turn the check off.

a11ied has no account, collects no telemetry, and sends no data to its authors or to
any other service.

## License

MIT. The source is at [hypothesi/a11ied](https://github.com/hypothesi/a11ied).
