/**
 * Copies the `a11ied` version into the files that name it outside npm: the MCP Registry
 * entry, the agent plugin and extension manifests, and the Docker image. `npm run
 * version-packages` runs it, so the version pull request updates them together with the
 * changelogs.
 *
 * It edits the version strings in place instead of rewriting the files, so their
 * formatting stays as oxfmt left it.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');

const TARGETS = [
   { path: 'server.json', pattern: /("version": ")[^"]+(")/gu, expected: 2 },
   {
      path: 'packages/skills/.claude-plugin/plugin.json',
      pattern: /("version": ")[^"]+(")/gu,
      expected: 1,
   },
   {
      path: 'packages/skills/.antigravity-plugin/plugin.json',
      pattern: /("version": ")[^"]+(")/gu,
      expected: 1,
   },
   { path: 'gemini-extension.json', pattern: /("version": ")[^"]+(")/gu, expected: 1 },
   { path: 'Dockerfile', pattern: /(ARG A11IED_VERSION=)\S+()/gu, expected: 1 },
];

async function syncTarget(target, version) {
   const file = resolve(ROOT, target.path);
   const text = await readFile(file, 'utf8');
   const found = text.match(target.pattern)?.length ?? 0;

   if (found !== target.expected) {
      throw new Error(
         `${target.path}: expected ${String(target.expected)} version strings, found ${String(found)}`,
      );
   }
   await writeFile(file, text.replace(target.pattern, `$1${version}$2`), 'utf8');
}

async function main() {
   const { version } = JSON.parse(
      await readFile(resolve(ROOT, 'packages/cli/package.json'), 'utf8'),
   );

   await Promise.all(TARGETS.map((target) => syncTarget(target, version)));
   process.stdout.write(
      `Set ${TARGETS.map((target) => target.path).join(', ')} to ${version}\n`,
   );
}

await main();
