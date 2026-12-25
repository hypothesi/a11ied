import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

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
const BROKER_EXIT_BUDGET_MS = 10_000;
const BROKER_EXIT_POLL_MS = 200;
/** Nothing listens on port 1, so the browser refuses the connection at once. */
const UNREACHABLE_URL = 'http://127.0.0.1:1/';

const startedSchema = z.object({
   result: z.object({ session: z.object({ brokerPid: z.number() }) }),
});

function isRunning(pid: number): boolean {
   try {
      process.kill(pid, 0);
      return true;
   } catch {
      return false;
   }
}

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

describe('a session that ends because sr open could not load the page', () => {
   it(
      'says that the session ended, and a later command does not keep its process alive',
      () =>
         withStateDir(tempRoots, async () => {
            const started = await runCli([
               'sr',
               'start',
               `${testServer.getBaseUrl()}/structure.html`,
               '--sr',
               'virtual',
               '--json',
            ]);
            const { brokerPid } = startedSchema.parse(parseJsonOutput(started.stdout))
               .result.session;

            const opened = await runCli(['sr', 'open', UNREACHABLE_URL]);
            await runCli(['sr', 'status']);

            expect(opened.stderr).toContain('The screen reader session ended');
            await expect
               .poll(() => isRunning(brokerPid), {
                  timeout: BROKER_EXIT_BUDGET_MS,
                  interval: BROKER_EXIT_POLL_MS,
               })
               .toStrictEqual(false);
         }),
      TEST_TIMEOUT_LONG,
   );
});
