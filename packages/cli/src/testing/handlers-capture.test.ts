import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { createTempRoot } from './fixtures.js';
import {
   EXIT_SUCCESS,
   parseJsonOutput,
   runCli,
   TEST_TIMEOUT_LONG,
   useTestServer,
} from './setup.js';

const tempRoots: string[] = [];
const testServer = useTestServer(tempRoots);

describe('a1 capture', () => {
   it(
      'reports the accessible name of the focused field, which its label gives',
      async () => {
         const out = join(await createTempRoot(tempRoots), 'focus.png');

         const run = await runCli([
            'capture',
            `${testServer.getBaseUrl()}/auth-login.html`,
            '--press',
            'Tab',
            '--out',
            out,
            '--json',
         ]);
         const { focused } = parseJsonOutput(run.stdout).result as {
            focused: { tag: string; name: string };
         };

         expect(run.status).toBe(EXIT_SUCCESS);
         expect(focused).toMatchObject({ tag: 'input', name: 'Email' });
      },
      TEST_TIMEOUT_LONG,
   );
});
