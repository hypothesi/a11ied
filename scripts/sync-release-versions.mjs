/**
 * Copies the `a11ied` version into the files that name it outside npm: the MCP Registry
 * entry, the agent plugin and extension manifests and the `npx a11ied@<version>` commands
 * they run, the `npx -y a11ied@<version>` commands in the skills, and the Docker image.
 * `npm run version-packages` runs it, so the version pull request updates them together
 * with the changelogs.
 *
 * It edits the version strings in place instead of rewriting the files, so their
 * formatting stays as oxfmt left it.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');

const VERSION_FIELD = /("version": ")[^"]+(")/gu;

// The Claude directory refuses an `npx` command without an exact version.
const NPX_PACKAGE = /("a11ied@)[^"]+(")/gu;

// The skills tell the agent to run this when `a1` is not installed.
// An exact version keeps the agent from running whatever npm publishes next.
const SKILL_NPX_COMMAND = /(npx -y a11ied@)[^\s`]+()/gu;

const TARGETS = [
   { path: 'server.json', replacements: [{ pattern: VERSION_FIELD, expected: 2 }] },
   {
      path: 'packages/skills/.claude-plugin/plugin.json',
      replacements: [
         { pattern: VERSION_FIELD, expected: 1 },
         { pattern: NPX_PACKAGE, expected: 1 },
      ],
   },
   {
      path: 'packages/skills/plugin.json',
      replacements: [{ pattern: VERSION_FIELD, expected: 1 }],
   },
   {
      path: 'packages/skills/mcp.json',
      replacements: [{ pattern: NPX_PACKAGE, expected: 1 }],
   },
   {
      path: 'packages/skills/.antigravity-plugin/plugin.json',
      replacements: [{ pattern: VERSION_FIELD, expected: 1 }],
   },
   {
      path: 'packages/skills/mcp_config.json',
      replacements: [{ pattern: NPX_PACKAGE, expected: 1 }],
   },
   {
      path: 'gemini-extension.json',
      replacements: [
         { pattern: VERSION_FIELD, expected: 1 },
         { pattern: NPX_PACKAGE, expected: 1 },
      ],
   },
   {
      path: 'packages/skills/skills/a11ied/SKILL.md',
      replacements: [{ pattern: SKILL_NPX_COMMAND, expected: 1 }],
   },
   {
      path: 'packages/skills/skills/a11ied-audit/SKILL.md',
      replacements: [{ pattern: SKILL_NPX_COMMAND, expected: 2 }],
   },
   {
      path: 'Dockerfile',
      replacements: [{ pattern: /(ARG A11IED_VERSION=)\S+()/gu, expected: 1 }],
   },
];

async function syncTarget(target, version) {
   const file = resolve(ROOT, target.path);
   let text = await readFile(file, 'utf8');

   for (const { pattern, expected } of target.replacements) {
      const found = text.match(pattern)?.length ?? 0;

      if (found !== expected) {
         throw new Error(
            `${target.path}: expected ${String(expected)} matches of ${String(pattern)}, found ${String(found)}`,
         );
      }
      text = text.replace(pattern, `$1${version}$2`);
   }
   await writeFile(file, text, 'utf8');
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
