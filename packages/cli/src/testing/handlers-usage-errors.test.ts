import { describe, expect, it } from 'vitest';

import { EXIT_USAGE, runCli, TEST_TIMEOUT_MEDIUM } from './setup.js';

const PAGE = ['--html', '<main><h1>Title</h1></main>'];

describe('a value the user must correct', () => {
   it.each([
      {
         name: 'an axe rule that does not exist',
         args: ['axe', ...PAGE, '--rule', 'bogus'],
         message: 'no rule named "bogus"',
      },
      {
         name: 'a criterion that does not exist',
         args: ['axe', ...PAGE, '--criterion', '1.4.33'],
         message: 'Did you mean 1.4.3',
      },
      {
         name: 'a misspelled output format',
         args: ['axe', ...PAGE, '--format', 'sarfi'],
         message: 'Use one of: text, json, sarif, earl',
      },
      {
         name: 'check --update-baseline with no baseline file',
         args: ['check', ...PAGE, '--update-baseline'],
         message: '--update-baseline requires --baseline',
      },
      {
         name: 'a batch file that does not exist',
         args: ['sr', 'batch', 'missing-steps.jsonl'],
         message: 'Could not read "missing-steps.jsonl"',
      },
   ])(
      'exits 2 with a correctable message for $name',
      async ({ args, message }) => {
         const result = await runCli(args);

         expect(result.status).toBe(EXIT_USAGE);
         expect(result.stderr).toContain(message);
      },
      TEST_TIMEOUT_MEDIUM,
   );
});
