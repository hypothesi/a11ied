import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import type { CaseOutcome } from './run.js';

const packageRoot = resolve(import.meta.dirname, '..');

/** Matches the indent oxfmt writes for the repo's other committed JSON. */
const JSON_INDENT = 3;

export const BASELINE_PATH = join(packageRoot, 'baseline.json');

export interface BaselineEntry {
   actRuleId: string;
   axeRuleId: string;
   testcaseId: string;
   expected: string;
   actual: string;
   /**
    * The platforms, as `process.platform` names them, where this contradiction happens.
    * Omitted, it happens everywhere. A test case that uses the browser's default font can
    * lay out differently on each OS, and axe's answer can follow the layout.
    */
   platforms?: NodeJS.Platform[];
}

export interface Baseline {
   /**
    * Contradictions that already existed when the check was switched on. axe-core's own
    * W3C-accepted report contains 111 of them, so a check that fails on any contradiction
    * would never pass. These are recorded so a new one still fails.
    */
   contradictions: BaselineEntry[];
}

export interface BaselineDiff {
   added: BaselineEntry[];
   removed: BaselineEntry[];
}

function toKey(entry: BaselineEntry): string {
   return [
      entry.actRuleId,
      entry.axeRuleId,
      entry.testcaseId,
      entry.expected,
      entry.actual,
   ].join('|');
}

/** The contradictions in a run, in the order the baseline stores them. */
export function listContradictions(outcomes: CaseOutcome[]): BaselineEntry[] {
   return outcomes
      .filter((outcome) => outcome.contradiction)
      .map((outcome) => ({
         actRuleId: outcome.actRuleId,
         axeRuleId: outcome.axeRuleId,
         testcaseId: outcome.testcaseId,
         expected: outcome.expected,
         actual: outcome.actual,
      }))
      .toSorted((left, right) => toKey(left).localeCompare(toKey(right)));
}

function appliesTo(entry: BaselineEntry, platform: NodeJS.Platform): boolean {
   return entry.platforms?.includes(platform) ?? true;
}

/**
 * Compares a run against the baseline in both directions. A new contradiction is a
 * regression. A contradiction that disappeared means the baseline is stale, and leaving
 * it in place would hide the next regression on that rule. Entries recorded for other
 * platforms are left out of both directions.
 */
export function diffBaseline(
   baseline: Baseline,
   current: BaselineEntry[],
   platform: NodeJS.Platform = process.platform,
): BaselineDiff {
   const expected = baseline.contradictions.filter((entry) => appliesTo(entry, platform));
   const baselineKeys = new Set(expected.map((entry) => toKey(entry)));
   const currentKeys = new Set(current.map((entry) => toKey(entry)));

   return {
      added: current.filter((entry) => !baselineKeys.has(toKey(entry))),
      removed: expected.filter((entry) => !currentKeys.has(toKey(entry))),
   };
}

/**
 * The baseline after recording a run on one platform. Entries for other platforms are
 * kept, and an entry that already names its platforms keeps them, so updating the
 * baseline on a Mac does not make the Linux run expect a Mac-only contradiction.
 */
export function mergeBaseline(
   baseline: Baseline,
   current: BaselineEntry[],
   platform: NodeJS.Platform = process.platform,
): BaselineEntry[] {
   const recorded = new Map(
      baseline.contradictions.map((entry) => [toKey(entry), entry]),
   );
   const otherPlatforms = baseline.contradictions.filter(
      (entry) => !appliesTo(entry, platform),
   );
   const currentKeys = new Set(current.map((entry) => toKey(entry)));

   return [
      ...current.map((entry) => recorded.get(toKey(entry)) ?? entry),
      ...otherPlatforms.filter((entry) => !currentKeys.has(toKey(entry))),
   ].toSorted((left, right) => toKey(left).localeCompare(toKey(right)));
}

/** Reads the committed baseline, treating a missing file as an empty one. */
export async function readBaseline(): Promise<Baseline> {
   try {
      const parsed: unknown = JSON.parse(await readFile(BASELINE_PATH, 'utf8'));
      if (
         typeof parsed === 'object' &&
         parsed !== null &&
         'contradictions' in parsed &&
         Array.isArray(parsed.contradictions)
      ) {
         return { contradictions: parsed.contradictions };
      }
      return { contradictions: [] };
   } catch {
      return { contradictions: [] };
   }
}

export async function writeBaseline(entries: BaselineEntry[]): Promise<void> {
   const body = JSON.stringify({ contradictions: entries }, undefined, JSON_INDENT);
   await writeFile(BASELINE_PATH, `${body}\n`, 'utf8');
}
