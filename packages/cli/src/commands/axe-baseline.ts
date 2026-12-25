import { readFile } from 'node:fs/promises';

import {
   axeBaselineSchema,
   type AxeBaseline,
   type AxeRunResult,
} from '@a11ied/contracts';
import {
   buildBaselineFromViolations,
   CliEnvironmentError,
   CliUsageError,
} from '@a11ied/core';
import { writeOutputFile } from '../lib/write-output-file.js';

const BASELINE_INDENT = 2;

function toCauseMessage(error: unknown): string {
   if (error instanceof Error) {
      return error.message;
   }
   return String(error);
}

async function readBaselineFile(path: string): Promise<string> {
   try {
      return await readFile(path, 'utf8');
   } catch (error) {
      throw new CliEnvironmentError(
         'baseline-unavailable',
         `Could not read baseline "${path}".`,
         { path, cause: toCauseMessage(error) },
      );
   }
}

function parseBaselineJson(path: string, raw: string): unknown {
   try {
      return JSON.parse(raw);
   } catch (error) {
      throw new CliUsageError(
         'invalid-baseline',
         `Baseline "${path}" is not valid JSON.`,
         { path, cause: toCauseMessage(error) },
      );
   }
}

/** Reads and validates a baseline file written by `a1 axe --update-baseline`. */
export async function readAxeBaseline(path: string): Promise<AxeBaseline> {
   const raw = await readBaselineFile(path);
   const parsedJson = parseBaselineJson(path, raw);
   const result = axeBaselineSchema.safeParse(parsedJson);
   if (!result.success) {
      throw new CliUsageError(
         'invalid-baseline',
         `Baseline "${path}" does not match the expected shape.`,
         { path },
      );
   }
   return result.data;
}

/** Writes one baseline file for `a1 axe --update-baseline`. */
export async function writeAxeBaseline(
   path: string,
   baseline: AxeBaseline,
): Promise<void> {
   const contents = `${JSON.stringify(baseline, undefined, BASELINE_INDENT)}\n`;
   try {
      await writeOutputFile(path, contents);
   } catch (error) {
      throw new CliEnvironmentError(
         'baseline-unavailable',
         `Could not write baseline "${path}".`,
         { path, cause: toCauseMessage(error) },
      );
   }
}

interface BaselineOptions {
   baseline?: string | undefined;
   updateBaseline?: boolean | undefined;
}

/** Call before the scan, so a missing --baseline is reported without waiting for it. */
export function assertBaselineOptions(options: BaselineOptions): void {
   if (options.updateBaseline && !options.baseline) {
      throw new CliUsageError(
         'missing-baseline-path',
         '--update-baseline requires --baseline <file>.',
      );
   }
}

/**
 * Reads the baseline file, or with `--update-baseline` writes one that accepts every
 * given violation. Returns nothing when no baseline file was given.
 */
export async function resolveAxeBaseline(
   violations: AxeRunResult['violations'],
   options: BaselineOptions,
): Promise<AxeBaseline | undefined> {
   assertBaselineOptions(options);
   if (!options.baseline) {
      return undefined;
   }
   if (!options.updateBaseline) {
      return readAxeBaseline(options.baseline);
   }

   const baseline = buildBaselineFromViolations(violations);
   await writeAxeBaseline(options.baseline, baseline);
   return baseline;
}
