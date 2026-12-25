---
'a11ied': patch
---

These mistakes now exit 2 with a one-line message that says how to correct them:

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
