import {
   cliExitCodes,
   type CliCommandFamily,
   type CliMessage,
   type CliOutputEnvelope,
   type DriverActionRequest,
   type DriverActionResult,
   type DriverMode,
   type Platform,
} from '@a11ied/contracts';
import {
   CliUsageError,
   getActiveDriverSession,
   MISSING_SESSION_MESSAGE,
   resolveAvailableDefaultTarget,
   resolveDriverMode,
   runDriverSessionAction,
   runEphemeralDriverAction,
   startDriverSession,
} from '@a11ied/core';
import type { DriveAutoStartOptions } from '../commands/drive-options.js';
import { parseTimeoutMs } from './parse-options.js';
import { errorLine } from './format.js';
import {
   type CommandExecution,
   createEnvelope,
   normalizeError,
   printOutput,
} from './helpers.js';
import { parsePlatform } from './resolvers.js';

export { parsePlatform, resolveOptionalCliTarget } from './resolvers.js';
// Fallow-ignore-next-line unused-export
export { resolveCliTarget, resolvePageTarget } from './resolvers.js';
// Fallow-ignore-next-line unused-export
export { resolveRunAxeSelection } from './resolvers.js';

type RenderText = (envelope: CliOutputEnvelope, options: { verbose: boolean }) => string;

/** Native owners must survive the one-shot CLI process to permit shutdown retries. */
export function getCLIDriverMode(target: Platform): DriverMode {
   return target === 'virtual' ? resolveDriverMode() : 'broker';
}

function resolveExitCode(execution: CommandExecution, ok: boolean): number {
   if (execution.exitCode !== undefined) {
      return execution.exitCode;
   }
   if (ok) {
      return cliExitCodes.success;
   }
   return cliExitCodes.internal;
}

function buildSuccessEnvelope(
   args: {
      family: CliCommandFamily;
      subcommand: string;
      wcagVersion: string | undefined;
   },
   execution: CommandExecution,
   startedAt: Date,
): { envelope: CliOutputEnvelope; exitCode: number } {
   const completedAt = new Date();
   const ok = execution.ok ?? true;
   const envelope = createEnvelope({
      ok,
      family: args.family,
      subcommand: args.subcommand,
      wcagVersion: args.wcagVersion,
      target: execution.target ?? undefined,
      result: execution.result ?? undefined,
      warnings: execution.warnings ?? [],
      errors: execution.errors ?? [],
      startedAt,
      completedAt,
   });

   return { envelope, exitCode: resolveExitCode(execution, ok) };
}

function buildErrorEnvelope(
   args: {
      family: CliCommandFamily;
      subcommand: string;
      wcagVersion: string | undefined;
   },
   error: unknown,
   startedAt: Date,
): { envelope: CliOutputEnvelope; exitCode: number } {
   const completedAt = new Date();
   const normalized = normalizeError(error);
   const envelope = createEnvelope({
      ok: false,
      family: args.family,
      subcommand: args.subcommand,
      wcagVersion: args.wcagVersion,
      target: undefined,
      result: undefined,
      warnings: [],
      errors: normalized.errors,
      startedAt,
      completedAt,
   });

   return { envelope, exitCode: normalized.exitCode };
}

function renderErrorText(failedEnvelope: CliOutputEnvelope): string {
   const code = failedEnvelope.errors[0]?.code ?? 'unknown';
   const message = failedEnvelope.errors[0]?.message ?? 'Unknown error';
   return errorLine(code, message);
}

/**
 * Prints a failed command as the error envelope and sets the exit code. A command that
 * streams its own output on success, such as `sr tail`, calls this for its failures.
 */
export async function reportCommandError(
   args: {
      family: CliCommandFamily;
      subcommand: string;
      wcagVersion: string | undefined;
      json: boolean | undefined;
      verbose?: boolean | undefined;
      out?: string | undefined;
   },
   error: unknown,
   startedAt: Date = new Date(),
): Promise<void> {
   const built = buildErrorEnvelope(args, error, startedAt);
   process.exitCode = built.exitCode;
   await printOutput({
      json: args.json,
      verbose: args.verbose,
      envelope: built.envelope,
      renderText: renderErrorText,
      out: args.out,
   });
}

// Fallow-ignore-next-line unused-export
export async function executeCommand(
   args: {
      family: CliCommandFamily;
      subcommand: string;
      wcagVersion: string | undefined;
      json: boolean | undefined;
      verbose?: boolean | undefined;
      out?: string | undefined;
   },
   handler: () => Promise<CommandExecution> | CommandExecution,
   renderText: RenderText,
): Promise<void> {
   const startedAt = new Date();

   try {
      const execution = await handler();
      const built = buildSuccessEnvelope(args, execution, startedAt);
      process.exitCode = built.exitCode;
      await printOutput({
         json: args.json,
         verbose: args.verbose,
         envelope: built.envelope,
         renderText,
         out: args.out,
      });
   } catch (error) {
      await reportCommandError(args, error, startedAt);
   }
}

/** Raised by every sr verb that needs a session when none is active. */
export function createNoSessionError(): CliUsageError {
   return new CliUsageError('missing-session', MISSING_SESSION_MESSAGE);
}

/** Builds the warnings that explain which screen reader was chosen when --sr was omitted. */
export function buildDefaultTargetWarnings(
   fallback: Awaited<ReturnType<typeof resolveAvailableDefaultTarget>>,
): CliMessage[] {
   const warnings: CliMessage[] = [
      { code: 'default-target-selected', message: fallback.message },
   ];
   if (fallback.warning) {
      warnings.push({
         code: 'virtual-target-simulation-warning',
         message: fallback.warning,
      });
   }
   return warnings;
}

/** Resolves --sr to a target, defaulting to the platform reader. */
export async function resolveScreenReaderTarget(options: {
   sr?: string | undefined;
}): Promise<{ target: Platform; warnings: CliMessage[] }> {
   if (options.sr) {
      return {
         target: parsePlatform(options.sr),
         warnings: [],
      };
   }
   const fallback = await resolveAvailableDefaultTarget();
   return { target: fallback.target, warnings: buildDefaultTargetWarnings(fallback) };
}

interface DriveActionCommandInput {
   subcommand: string;
   /** What the user typed after `sr`, printed as the heading; defaults to the subcommand. */
   commandLine?: string | undefined;
   /** A function runs inside the command, so its usage errors become the error envelope. */
   request: DriverActionRequest | (() => DriverActionRequest);
   autoStart?: boolean;
   options: DriveAutoStartOptions;
   renderText: RenderText;
   /** Turns a successful action into a failed check, such as text that was not found. */
   verdict?: (result: DriverActionResult) => CliMessage | undefined;
}

/** Applies a verdict: a returned message fails the command with exit code 4. */
function applyVerdict(
   input: DriveActionCommandInput,
   execution: CommandExecution,
   result: DriverActionResult,
): CommandExecution {
   const failure = input.verdict?.(result);
   if (!failure) {
      return execution;
   }
   return {
      ...execution,
      ok: false,
      exitCode: cliExitCodes.assertion,
      errors: [failure],
   };
}

function renderPhraseText(envelope: CliOutputEnvelope): string {
   const result = envelope.result;
   if (!result || typeof result.state !== 'object' || result.state === null) {
      return '';
   }
   const phrase = 'lastSpokenPhrase' in result.state ? result.state.lastSpokenPhrase : '';
   return typeof phrase === 'string' ? phrase : '';
}

/** Adds the typed command line to the result so the text renderer can print it. */
function withCommandLine(
   input: DriveActionCommandInput,
   result: Record<string, unknown>,
): Record<string, unknown> {
   return { ...result, commandLine: input.commandLine ?? input.subcommand };
}

function resolveRequest(input: DriveActionCommandInput): DriverActionRequest {
   if (typeof input.request === 'function') {
      return input.request();
   }
   return input.request;
}

async function runEphemeral(input: DriveActionCommandInput): Promise<CommandExecution> {
   const { target, warnings } = await resolveScreenReaderTarget(input.options);
   const result = await runEphemeralDriverAction({
      target,
      request: resolveRequest(input),
      timeoutMs: parseTimeoutMs(input.options.timeout),
   });
   return applyVerdict(
      input,
      {
         target: { kind: 'driver-target', value: target },
         result: withCommandLine(input, result),
         warnings,
      },
      result,
   );
}

async function runAutoStart(input: DriveActionCommandInput): Promise<CommandExecution> {
   const { target, warnings } = await resolveScreenReaderTarget(input.options);
   const started = await startDriverSession({ target, mode: getCLIDriverMode(target) });
   const result = await runDriverSessionAction(resolveRequest(input), {
      timeoutMs: parseTimeoutMs(input.options.timeout),
   });
   warnings.push({
      code: 'session-auto-started',
      message: `No session was active, so a ${started.session.target} session was started.`,
   });
   return applyVerdict(
      input,
      {
         target: { kind: 'driver-session', value: target },
         result: withCommandLine(input, result),
         warnings,
      },
      result,
   );
}

async function runDriveAction(input: DriveActionCommandInput): Promise<CommandExecution> {
   const request = resolveRequest(input);
   if (input.options.ephemeral) {
      return runEphemeral(input);
   }
   const session = await getActiveDriverSession();
   if (!session) {
      if (input.autoStart) {
         return runAutoStart(input);
      }
      throw createNoSessionError();
   }
   const warnings: CliMessage[] = [];
   if (input.options.sr && input.options.sr !== session.target) {
      warnings.push({
         code: 'session-target-ignored',
         message: `A ${session.target} session is active; --sr ${input.options.sr} only applies when a session has to be started.`,
      });
   }
   const result = await runDriverSessionAction(request, {
      timeoutMs: parseTimeoutMs(input.options.timeout),
   });
   return applyVerdict(
      input,
      {
         target: { kind: 'driver-session', value: session.target },
         result: withCommandLine(input, result),
         warnings,
      },
      result,
   );
}

// Fallow-ignore-next-line unused-export
export async function executeDriveActionCommand(
   input: DriveActionCommandInput,
): Promise<void> {
   await executeCommand(
      {
         family: 'sr',
         subcommand: input.subcommand,
         wcagVersion: undefined,
         json: input.options.json,
         verbose: input.options.verbose,
      },
      () => runDriveAction(input),
      input.options.phrase ? renderPhraseText : input.renderText,
   );
}
