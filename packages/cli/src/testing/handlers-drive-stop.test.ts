import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
   withStateDir,
   runCli,
   parseJsonOutput,
   EXIT_USAGE,
   TEST_TIMEOUT_LONG,
   useTestServer,
} from './setup.js';

const tempRoots: string[] = [];
const testServer = useTestServer(tempRoots);

describe('cli sr stop --out with a path that cannot be written', () => {
   it(
      'exits 2 and leaves the session and its transcript in place',
      () =>
         withStateDir(tempRoots, async () => {
            const folder = await mkdtemp(join(tmpdir(), 'a11ied-stop-out-'));
            tempRoots.push(folder);
            await runCli([
               'sr',
               'start',
               `${testServer.getBaseUrl()}/structure.html`,
               '--sr',
               'virtual',
               '--idle-timeout',
               '1',
            ]);
            await runCli(['sr', 'next', 'heading']);

            const refused = await runCli([
                  'sr',
                  'stop',
                  '--out',
                  folder,
                  '--format',
                  'md',
               ]),
               transcript = await runCli(['sr', 'transcript', '--json']);
            await runCli(['sr', 'stop']);

            expect(refused.status).toBe(EXIT_USAGE);
            expect(refused.stderr).toContain('is a folder');
            expect(parseJsonOutput(transcript.stdout)).toHaveProperty(
               'result.transcript.entries.0',
            );
         }),
      TEST_TIMEOUT_LONG,
   );
});
