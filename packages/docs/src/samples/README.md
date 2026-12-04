# Samples

Each file is text the docs show in a code block. Pages import them with `?raw`.

Most files are real `a1` output, captured against the practice page at `/demo/team/`.
`PRACTICE_URL` stands for that page's address, and `withPracticeURL()` in
`src/lib/practice.ts` fills it in. A line holding only `...` marks output left out to
keep the block short.

To refresh an output sample, run the command the page shows above it and paste the
result here. The simulated screen reader prints three lines after each result,
`Keyboard focus`, `Reader cursor identity`, and `Target identity`. The samples leave
them out, and the screen reader guide says so.

The `capture-*.txt` samples replace the folder in the `Saved` line with `/home/you/`,
because `a1 capture` prints the full path of the file it wrote. `audit-status.txt` is
`a1 audit status` for a one-page audit of the practice page, created with
`a1 audit init <practice page> --page --id team-audit` and scanned with `a1 audit scan`.

`doctor-reader.txt` is `a1 doctor --task reader` on a Mac that is set up for VoiceOver.
The `test-*.mjs.txt` files are the same test for Mocha, Jest, and Playwright Test. Each
passes against the fixed practice page with the command the testing guide shows under
it.

`mcp-config.json.txt`, `github-workflow.yml.txt`, and the `*.ts.txt` files are examples
a reader copies. The test examples pass against the practice page. Run them again
after changing one.

The `compat-*.ts.txt` files import `@a11ied/compat`, and each `compat-*-output.txt` is
what its example prints. Type-check and run an example again after changing it, or after
the compatibility data is synchronized, because the output names browser versions.
