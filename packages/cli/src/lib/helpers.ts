import { stripVTControlCharacters } from 'node:util';

import {
   cliExitCodes,
   cliOutputEnvelopeSchema,
   type CliCommandFamily,
   type CliMessage,
   type CliOutputEnvelope,
} from '#contracts';
import { CliEnvironmentError, CliUsageError } from '#core';
import { CLI_VERSION, JSON_INDENT } from './constants.js';
import { warningLine } from './format.js';
import { writeOutputFile } from './write-output-file.js';

export interface CommandExecution {
   ok?: boolean;
   exitCode?: number;
   result: Record<string, unknown> | undefined;
   target?: Record<string, unknown> | undefined;
   warnings?: CliMessage[];
   errors?: CliMessage[];
}

function resolveWcagVersion(version: string | undefined): string | undefined {
   if (version === '2.1' || version === '2.2') {
      return version;
   }
   return undefined;
}

function buildErrorDetail(error: {
   details: Record<string, unknown> | undefined;
}): { details: Record<string, unknown> } | Record<string, never> {
   if (error.details) {
      return { details: error.details };
   }
   return {};
}

function buildCommandObject(args: {
   family: CliCommandFamily;
   subcommand: string;
   wcagVersion: string | undefined;
}): Record<string, unknown> {
   const base: Record<string, unknown> = {
      family: args.family,
      subcommand: args.subcommand,
      version: CLI_VERSION,
   };
   const commandWcagVersion = resolveWcagVersion(args.wcagVersion);
   if (commandWcagVersion) {
      base.wcagVersion = commandWcagVersion;
   }
   return base;
}

export function createEnvelope(args: {
   ok: boolean;
   family: CliCommandFamily;
   subcommand: string;
   wcagVersion: string | undefined;
   target: Record<string, unknown> | undefined;
   result: Record<string, unknown> | undefined;
   warnings: CliMessage[];
   errors: CliMessage[];
   startedAt: Date;
   completedAt: Date;
}): CliOutputEnvelope {
   return cliOutputEnvelopeSchema.parse({
      ok: args.ok,
      command: buildCommandObject(args),
      target: args.target,
      result: args.result,
      warnings: args.warnings,
      errors: args.errors,
      meta: {
         schemaVersion: '1',
         startedAt: args.startedAt.toISOString(),
         completedAt: args.completedAt.toISOString(),
         durationMs: Math.max(0, args.completedAt.getTime() - args.startedAt.getTime()),
      },
   });
}

interface PrintOutputOptions {
   json: boolean | undefined;
   verbose: boolean | undefined;
   envelope: CliOutputEnvelope;
   renderText: (envelope: CliOutputEnvelope, options: { verbose: boolean }) => string;
   out?: string | undefined;
}

function printWarningsToStderr(warnings: CliMessage[]): void {
   for (const warning of warnings) {
      process.stderr.write(`${warningLine(warning.message)}\n`);
   }
}

/**
 * Prints one command's output. Warnings go to stderr, and the JSON envelope always goes
 * to stdout so a script parsing `--json` sees the full detail either way.
 *
 * A command that produced a result prints it to stdout even when the result is a failed
 * check, because the report is what the caller asked for and the exit code carries the
 * verdict. `a1 sr expect "Save" > report.txt` keeps its report. A command that produced
 * no result prints its error to stderr instead, so a piped stdout stream stays empty.
 */
async function writeTextOutput(body: string, out: string | undefined): Promise<void> {
   if (out) {
      await writeOutputFile(out, `${body}\n`);
      return;
   }
   process.stdout.write(`${body}\n`);
}

export async function printOutput(opts: PrintOutputOptions): Promise<void> {
   printWarningsToStderr(opts.envelope.warnings);
   const body = opts.renderText(opts.envelope, { verbose: Boolean(opts.verbose) });

   if (opts.json) {
      const output = `${JSON.stringify(opts.envelope, undefined, JSON_INDENT)}\n`;
      if (opts.out) {
         await writeOutputFile(opts.out, output);
      } else {
         process.stdout.write(output);
      }
      if (!opts.envelope.ok) {
         process.stderr.write(`${body}\n`);
      }
      return;
   }

   if (opts.envelope.result === undefined) {
      process.stderr.write(`${body}\n`);
      return;
   }
   await writeTextOutput(body, opts.out);
}

interface NormalizedError {
   exitCode: number;
   errors: CliMessage[];
}

/**
 * Playwright appends a colored "Call log:" of its internal steps to an error message. It
 * repeats the message, so only the first part is kept, without the color codes.
 */
function cleanErrorMessage(message: string): string {
   const [summary = ''] = stripVTControlCharacters(message).split(/\nCall log:/u);
   return summary.trim();
}

const NAVIGATION_FAILURE_PATTERN =
   /^page\.goto: (?<reason>net::ERR_[A-Z_]+|Timeout \d+ms exceeded)(?: at (?<url>\S+))?/u;

/** Builds the error for a page that did not load, such as a server that is not running. */
function buildNavigationError(message: string): NormalizedError | undefined {
   const match = NAVIGATION_FAILURE_PATTERN.exec(message),
      reason = match?.groups?.reason,
      url = match?.groups?.url;
   if (reason === undefined) {
      return undefined;
   }
   const page = url === undefined ? 'the page' : `"${url}"`;
   return {
      exitCode: cliExitCodes.environment,
      errors: [
         {
            code: 'target-unavailable',
            message: `Could not load ${page}: ${reason}. Check the address, and that the server is running.`,
            details: { ...(url === undefined ? {} : { url }), cause: reason },
         },
      ],
   };
}

function buildKnownError(error: CliUsageError | CliEnvironmentError): NormalizedError {
   const message = cleanErrorMessage(error.message);
   return {
      exitCode: error.exitCode,
      errors: [{ code: error.code, message, ...buildErrorDetail(error) }],
   };
}

function buildGenericError(rawMessage: string): NormalizedError {
   const message = cleanErrorMessage(rawMessage);
   return {
      exitCode: cliExitCodes.internal,
      errors: [{ code: 'internal-error', message }],
   };
}

function classifyError(error: unknown): NormalizedError {
   const rawMessage = error instanceof Error ? error.message : String(error);
   /*
    * The broker reports a page that failed to load as its own error, so the check runs
    * before the error class is looked at.
    */
   const navigationError = buildNavigationError(cleanErrorMessage(rawMessage));
   if (navigationError) {
      return navigationError;
   }
   if (error instanceof CliUsageError || error instanceof CliEnvironmentError) {
      return buildKnownError(error);
   }
   return buildGenericError(rawMessage);
}

const SESSION_ENDED_HINT =
   'The screen reader session ended because the page did not open. Start a new one with "a1 sr start".';

/** A failed `sr open` ends the session, and the next command would fail unexplained. */
function hasEndedSession(error: unknown): boolean {
   return (
      (error instanceof CliUsageError || error instanceof CliEnvironmentError) &&
      error.details?.sessionEnded === true
   );
}

export function normalizeError(error: unknown): NormalizedError {
   const normalized = classifyError(error),
      [first, ...others] = normalized.errors;
   if (first === undefined || !hasEndedSession(error)) {
      return normalized;
   }
   const ended = {
      ...first,
      message: `${first.message} ${SESSION_ENDED_HINT}`,
      details: { ...first.details, sessionEnded: true },
   };
   return { ...normalized, errors: [ended, ...others] };
}
