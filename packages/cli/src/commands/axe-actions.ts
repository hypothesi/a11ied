import {
   axeFailOnImpactSchema,
   cliExitCodes,
   type AxeBaseline,
   type AxeFailOnImpact,
   type AxeRunResult,
   type AxeVerdict,
} from '#contracts';
import type * as Core from '#core';
import type { DocumentLoad } from '#core';
import {
   parseCookies,
   parseHeaders,
   parseViewport,
   type AxeScanCliOptions,
} from './axe-scan-options.js';
import { parseChoiceOption, parseTimeoutMs } from '../lib/parse-options.js';

export interface AxeActionOptions extends AxeScanCliOptions {
   json?: boolean;
   verbose?: boolean;
   html?: string;
   timeout?: string;
   wcag: string;
   criterion?: string;
   level?: string;
   rule?: string[];
   failOn?: string;
   baseline?: string;
   updateBaseline?: boolean;
}

type RunAxeSelection =
   | { kind: 'all' }
   | { kind: 'criterion'; criterion: string }
   | { kind: 'level'; level: string }
   | { kind: 'rule'; ruleIds: string[] };

function buildScanOptions(
   core: typeof Core,
   options: AxeActionOptions,
   load: DocumentLoad,
): {
   timeoutMs: number | undefined;
   selector: string | undefined;
   exclude: string | undefined;
   waitFor: string | undefined;
   click: string | undefined;
   viewport: { width: number; height: number } | undefined;
   extraHeaders: Record<string, string> | undefined;
   cookies: Array<{ name: string; value: string; url: string }> | undefined;
} {
   const url = load.kind === 'goto' ? load.url : undefined;
   return {
      timeoutMs: parseTimeoutMs(options.timeout),
      selector: options.selector,
      exclude: options.exclude,
      waitFor: options.waitFor,
      click: options.click,
      viewport: parseViewport(core.CliUsageError, options.viewport),
      extraHeaders: parseHeaders(core.CliUsageError, options.header),
      cookies: parseCookies(core.CliUsageError, options.cookie, url),
   };
}

async function runAxeForSelection(args: {
   core: typeof Core;
   load: DocumentLoad;
   selection: RunAxeSelection;
   wcagVersion: string;
   scanOptions: ReturnType<typeof buildScanOptions>;
}): Promise<AxeRunResult> {
   const base = { wcagVersion: args.wcagVersion, ...args.scanOptions };

   if (args.selection.kind === 'criterion') {
      return args.core.runAxe(args.load, {
         ...base,
         criterion: args.selection.criterion,
      });
   }
   if (args.selection.kind === 'level') {
      return args.core.runAxe(args.load, { ...base, level: args.selection.level });
   }
   if (args.selection.kind === 'all') {
      return args.core.runAxe(args.load, base);
   }
   return args.core.runAxe(args.load, { ...base, ruleIds: args.selection.ruleIds });
}

function parseFailOn(failOn: string | undefined): AxeFailOnImpact {
   return parseChoiceOption(axeFailOnImpactSchema, failOn, 'fail-on') ?? 'minor';
}

async function resolveBaseline(
   core: typeof Core,
   violations: AxeRunResult['violations'],
   options: AxeActionOptions,
): Promise<AxeBaseline | undefined> {
   if (!options.baseline) {
      if (options.updateBaseline) {
         throw new core.CliUsageError(
            'missing-baseline-path',
            '--update-baseline requires --baseline <file>.',
         );
      }
      return undefined;
   }

   const { readAxeBaseline, writeAxeBaseline } = await import('./axe-baseline.js');
   if (options.updateBaseline) {
      const baseline = core.buildBaselineFromViolations(violations);
      await writeAxeBaseline(options.baseline, baseline);
      return baseline;
   }

   return readAxeBaseline(options.baseline);
}

interface AxeTargetScan {
   target: { kind: string; value: string };
   result: AxeRunResult;
}

export interface AxeTargetOutcome {
   target: { kind: string; value: string };
   result: AxeRunResult & { verdict: AxeVerdict };
   exitCode: number;
}

async function scanAxeTarget(
   target: string | undefined,
   options: AxeActionOptions,
): Promise<AxeTargetScan> {
   const [{ resolvePageTarget, resolveRunAxeSelection }, { buildPageTargetInput }, core] =
      await Promise.all([
         import('../lib/execute.js'),
         import('../lib/target-input.js'),
         import('#core'),
      ]);
   const resolved = await resolvePageTarget(buildPageTargetInput(target, options, 'axe'));
   const result = await runAxeForSelection({
      core,
      load: resolved.load,
      selection: resolveRunAxeSelection(options),
      wcagVersion: options.wcag,
      scanOptions: buildScanOptions(core, options, resolved.load),
   });

   return { target: resolved.reportTarget, result };
}

/**
 * Scans every target, then reads or writes the baseline file once for all of them, so
 * `--update-baseline` records the findings of every scanned page.
 */
export async function handleAxeTargets(
   targets: ReadonlyArray<string | undefined>,
   options: AxeActionOptions,
): Promise<AxeTargetOutcome[]> {
   const core = await import('#core');
   const failOn = parseFailOn(options.failOn);
   const scans = await Promise.all(
      targets.map((target) => scanAxeTarget(target, options)),
   );
   const baseline = await resolveBaseline(
      core,
      scans.flatMap((scan) => scan.result.violations),
      options,
   );

   return scans.map((scan) => {
      const verdict = core.evaluateAxeVerdict({
         violations: scan.result.violations,
         failOn,
         ...(baseline ? { baseline } : {}),
      });
      return {
         target: scan.target,
         result: { ...scan.result, verdict },
         exitCode: verdict.passed ? cliExitCodes.success : cliExitCodes.assertion,
      };
   });
}

export async function handleAxeAction(
   target: string | undefined,
   options: AxeActionOptions,
): Promise<AxeTargetOutcome> {
   const [outcome] = await handleAxeTargets([target], options);
   if (!outcome) {
      throw new Error('The scan returned no report.');
   }
   return outcome;
}
