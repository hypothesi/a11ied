import { cliExitCodes, wcagLevelSchema, type AxeVerdict } from '@a11ied/contracts';
import type * as Core from '@a11ied/core';
import type { PageCheck } from '@a11ied/core';
import { parseChoiceOption, parseTimeoutMs } from '../lib/parse-options.js';

export interface CheckActionOptions {
   json?: boolean;
   verbose?: boolean;
   html?: string;
   timeout?: string;
   waitFor?: string;
   click?: string;
   wcag: string;
   level?: string;
   failOn?: string;
   baseline?: string;
   updateBaseline?: boolean;
   storageState?: string;
}

async function buildVerdict(
   core: typeof Core,
   report: PageCheck,
   options: CheckActionOptions,
): Promise<AxeVerdict> {
   const [{ axeFailOnImpactSchema }, { resolveAxeBaseline }] = await Promise.all([
      import('@a11ied/contracts'),
      import('./axe-baseline.js'),
   ]);
   const failOn =
      parseChoiceOption(axeFailOnImpactSchema, options.failOn, 'fail-on') ??
      core.DEFAULT_FAIL_ON_IMPACT;
   const baseline = await resolveAxeBaseline(report.axe.violations, options);

   return core.evaluateAxeVerdict({
      violations: report.axe.violations,
      failOn,
      ...(baseline ? { baseline } : {}),
   });
}

export interface CheckRun {
   target: { kind: string; value: string };
   check: PageCheck;
   verdict: AxeVerdict;
   nextCommands: string[];
   exitCode: number;
}

/**
 * Runs the check and returns the typed result. `handleCheckAction` wraps this for the
 * envelope; `--format earl` needs the `PageCheck` itself.
 */
export async function runCheck(
   target: string | undefined,
   options: CheckActionOptions,
): Promise<CheckRun> {
   const [
      { resolvePageTarget },
      { buildPageTargetInput },
      core,
      { assertBaselineOptions },
   ] = await Promise.all([
      import('../lib/execute.js'),
      import('../lib/target-input.js'),
      import('@a11ied/core'),
      import('./axe-baseline.js'),
   ]);
   assertBaselineOptions(options);
   const resolved = await resolvePageTarget(
      buildPageTargetInput(target, options, 'check'),
   );

   const check = await core.runPageCheck({
      load: resolved.load,
      target: resolved.target,
      metadata: resolved.metadata,
      userHints: resolved.userHints,
      wcagVersion: options.wcag,
      level: parseChoiceOption(wcagLevelSchema, options.level, 'level'),
      timeoutMs: parseTimeoutMs(options.timeout),
      waitFor: options.waitFor,
      click: options.click,
      storageStatePath: options.storageState,
   });
   const verdict = await buildVerdict(core, check, options);

   return {
      target: resolved.reportTarget,
      check,
      verdict,
      nextCommands: core.buildNextCommands({
         axe: check.axe,
         criteria: check.criteria,
         target: resolved.reportTarget.value,
         roles: check.tree.roles,
      }),
      exitCode: verdict.passed ? cliExitCodes.success : cliExitCodes.assertion,
   };
}

export async function handleCheckAction(
   target: string | undefined,
   options: CheckActionOptions,
): Promise<{
   target: { kind: string; value: string };
   result: Record<string, unknown>;
   exitCode: number;
}> {
   const run = await runCheck(target, options);

   return {
      target: run.target,
      result: { ...run.check, verdict: run.verdict, nextCommands: run.nextCommands },
      exitCode: run.exitCode,
   };
}
