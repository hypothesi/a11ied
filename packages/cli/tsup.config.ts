import { defineConfig } from 'tsup';
import { cp } from 'node:fs/promises';
import { resolve } from 'node:path';

import skillsManifest from '../skills/ai.json' with { type: 'json' };

const SKILLS_SOURCE = resolve(import.meta.dirname, '../skills');
const SKILLS_OUT = resolve(import.meta.dirname, 'dist/skills');

/**
 * The skills and the ai.json that lists them. The agent plugin manifests next to them in
 * packages/skills install from the repo, so they stay out of the npm package.
 */
const PACKED_SKILL_PATHS = [
   'ai.json',
   ...Object.values(skillsManifest.skills).map((skill) => skill.path),
];

/** Left to the installed packages: native drivers, browsers, and everything they load. */
const nodeExternals = [
   '@guidepup/guidepup',
   '@guidepup/setup',
   '@guidepup/virtual-screen-reader',
   '@guidepup/record',
   'playwright',
   'playwright-core',
   'chromium-bidi',
   'chromium-bidi/lib/cjs/bidiMapper/BidiMapper',
   'chromium-bidi/lib/cjs/cdp/CdpConnection',
   'jsdom',
   'axe-core',
   'proper-lockfile',
   'pngjs',
   'yaml',
   '@modelcontextprotocol/sdk',
   'vitest',
];

export default defineConfig([
   {
      entry: {
         index: 'src/index.ts',
         cli: 'src/cli.ts',
         test: 'src/test/index.ts',
         vitest: 'src/vitest/index.ts',
      },
      format: ['esm'],
      dts: true,
      external: nodeExternals,
      onSuccess: async (): Promise<void> => {
         await Promise.all(
            PACKED_SKILL_PATHS.map((path) =>
               cp(resolve(SKILLS_SOURCE, path), resolve(SKILLS_OUT, path), {
                  recursive: true,
               }),
            ),
         );
      },
   },
   {
      // Runs inside Vitest browser mode, so it carries everything but vitest itself.
      entry: { browser: 'src/browser/index.ts' },
      format: ['esm'],
      platform: 'browser',
      dts: true,
      external: ['vitest'],
      noExternal: [/^(?!vitest$).*/u],
   },
]);
