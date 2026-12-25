import {
   cliCommandFamilySchema,
   cliExitCodes,
   type CliCommandFamily,
} from '@a11ied/contracts';
import type { Command, CommanderError } from 'commander';
import { JSON_INDENT } from './constants.js';
import { errorLine } from './format.js';
import { createEnvelope, normalizeError } from './helpers.js';

/** Commander throws these after printing help or the version, which is not a failure. */
const DISPLAY_CODES = new Set(['commander.helpDisplayed', 'commander.version']);
const COMMANDER_CODE_PREFIX = 'commander.';
const COMMANDER_MESSAGE_PREFIX = /^error: /u;
const CAMEL_CASE_BOUNDARY = /(?<lower>[a-z])(?<upper>[A-Z])/gu;

/** Drops Commander's "error: " prefix and starts the sentence with a capital letter. */
export function formatCommanderMessage(message: string): string {
   const sentence = message.replace(COMMANDER_MESSAGE_PREFIX, '');
   return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}`;
}

function findSubcommand(command: Command, name: string): Command | undefined {
   return command.commands.find(
      (child) => child.name() === name || child.aliases().includes(name),
   );
}

/** Follows the command names in the arguments as far as the command tree goes. */
function listCommandNames(program: Command, userArgs: readonly string[]): string[] {
   const names: string[] = [];
   let current = program;
   for (const arg of userArgs.filter((entry) => !entry.startsWith('-'))) {
      const next = findSubcommand(current, arg);
      if (!next) {
         break;
      }
      names.push(next.name());
      current = next;
   }
   return names;
}

function findCommandPath(
   program: Command,
   userArgs: readonly string[],
): { family: CliCommandFamily; subcommand: string } {
   const names = listCommandNames(program, userArgs);
   const parsed = cliCommandFamilySchema.safeParse(names[0]);
   if (!parsed.success) {
      return { family: 'a1', subcommand: 'a1' };
   }
   return { family: parsed.data, subcommand: names.at(-1) ?? parsed.data };
}

/** Turns commander.unknownOption into unknown-option, the shape of every other code. */
function toErrorCode(commanderCode: string): string {
   return commanderCode
      .replace(COMMANDER_CODE_PREFIX, '')
      .replaceAll(CAMEL_CASE_BOUNDARY, '$<lower>-$<upper>')
      .toLowerCase();
}

/**
 * Finishes a run that Commander stopped, such as an unknown option or a missing argument.
 * Commander has already printed the error to stderr. This sets the usage exit code, and
 * with --json it also prints the error envelope every other usage error prints.
 */
export function reportCommanderError(
   error: CommanderError,
   run: { program: Command; userArgs: readonly string[] },
): void {
   const { userArgs } = run;
   if (DISPLAY_CODES.has(error.code)) {
      process.exitCode = error.exitCode;
      return;
   }
   process.exitCode = cliExitCodes.usage;
   if (!userArgs.includes('--json')) {
      return;
   }
   const now = new Date();
   const envelope = createEnvelope({
      ok: false,
      ...findCommandPath(run.program, userArgs),
      wcagVersion: undefined,
      target: undefined,
      result: undefined,
      warnings: [],
      errors: [
         {
            code: toErrorCode(error.code),
            message: formatCommanderMessage(error.message),
         },
      ],
      startedAt: now,
      completedAt: now,
   });
   process.stdout.write(`${JSON.stringify(envelope, undefined, JSON_INDENT)}\n`);
}

/**
 * Reports an error a command threw outside its own error handling, such as an option
 * value that is parsed before the command runs. Node would print a stack trace and exit
 * 1, which is not an exit code a1 documents.
 */
export function reportUncaughtError(
   error: unknown,
   run: { program: Command; userArgs: readonly string[] },
): void {
   const { errors, exitCode } = normalizeError(error),
      now = new Date();
   process.exitCode = exitCode;
   if (run.userArgs.includes('--json')) {
      const envelope = createEnvelope({
         ok: false,
         ...findCommandPath(run.program, run.userArgs),
         wcagVersion: undefined,
         target: undefined,
         result: undefined,
         warnings: [],
         errors,
         startedAt: now,
         completedAt: now,
      });
      process.stdout.write(`${JSON.stringify(envelope, undefined, JSON_INDENT)}\n`);
   }
   process.stderr.write(
      `${errorLine(errors[0]?.code ?? 'unknown', errors[0]?.message ?? 'Unknown error')}\n`,
   );
}
