/**
 * Builds the Gemini CLI extension archive that the release attaches to each GitHub
 * release. Gemini CLI installs an extension from the root of a repository or archive and
 * loads skills only from `skills/` there, so the archive puts `gemini-extension.json`
 * next to a `skills/` folder holding the skills that `packages/skills/ai.json` lists.
 *
 * Usage: node scripts/pack-gemini-extension.mjs <output.tar.gz>
 */
import { execFile } from 'node:child_process';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { parseArgs, promisify } from 'node:util';

const ROOT = resolve(import.meta.dirname, '..');
const SKILLS = join(ROOT, 'packages/skills');

async function main() {
   const [output] = parseArgs({ allowPositionals: true }).positionals;

   if (!output) {
      throw new Error('Usage: node scripts/pack-gemini-extension.mjs <output.tar.gz>');
   }

   const manifest = JSON.parse(await readFile(join(SKILLS, 'ai.json'), 'utf8'));
   const staging = await mkdtemp(join(tmpdir(), 'a11ied-gemini-'));

   try {
      await Promise.all([
         cp(join(ROOT, 'gemini-extension.json'), join(staging, 'gemini-extension.json')),
         cp(join(ROOT, 'LICENSE'), join(staging, 'LICENSE')),
         ...Object.values(manifest.skills).map((skill) =>
            cp(join(SKILLS, skill.path), join(staging, 'skills', basename(skill.path)), {
               recursive: true,
            }),
         ),
      ]);
      await promisify(execFile)('tar', ['-czf', resolve(output), '-C', staging, '.']);
   } finally {
      await rm(staging, { recursive: true, force: true });
   }
   process.stdout.write(`Wrote ${resolve(output)}\n`);
}

await main();
