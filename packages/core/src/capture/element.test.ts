import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PNG } from 'pngjs';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
   cleanupTempRoots,
   createTempRoot,
   createTestServer,
} from '../../../cli/src/testing/fixtures.js';
import { capturePage } from './runtime.js';

const timeoutMs = 60_000;

const server = createTestServer(),
   tempRoots: string[] = [];

beforeAll(async () => {
   await server.start();
});

afterAll(async () => {
   await server.stop();
});

afterEach(async () => {
   await cleanupTempRoots(tempRoots);
});

describe('capture of one element', () => {
   it(
      'ends the picture of a fixed dialog at the viewport and reports what is cut off',
      async () => {
         const out = resolve(await createTempRoot(tempRoots), 'dialog.png'),
            viewport = { width: 300, height: 120 };

         // `dialog.html` fixes a 20rem panel in place, wider and taller than this viewport.
         const result = await capturePage(`${server.getBaseUrl()}/dialog.html`, {
            viewport: `${String(viewport.width)}x${String(viewport.height)}`,
            click: ['#open-dialog'],
            selector: '[role="dialog"]',
            out,
         });
         const picture = PNG.sync.read(readFileSync(out));

         expect(result.cutOffByViewport?.bottom).toBeGreaterThan(0);
         expect(result.cutOffByViewport?.right).toBeGreaterThan(0);
         expect({ width: picture.width, height: picture.height }).toEqual(viewport);
      },
      timeoutMs,
   );
});
