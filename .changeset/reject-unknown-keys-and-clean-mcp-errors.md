---
'a11ied': patch
---

More mistakes now stop with a message you can act on:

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
