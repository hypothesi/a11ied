import { InvalidArgumentError } from 'commander';
import { CliUsageError } from '@a11ied/core';

/** A Zod enum, typed by the two members the parser uses so the CLI need not import Zod. */
interface ChoiceSchema<Choice extends string> {
   readonly options: readonly Choice[];
   safeParse: (value: unknown) => { success: true; data: Choice } | { success: false };
}

interface NumberRule {
   readonly isValid: (parsed: number) => boolean;
   /** Completes "--<field> must be ...". */
   readonly requirement: string;
}

const MAX_PORT = 65_535;

const COUNT_RULE: NumberRule = {
      isValid: (parsed) => Number.isInteger(parsed) && parsed >= 0,
      requirement: 'a whole number',
   },
   PORT_RULE: NumberRule = {
      isValid: (parsed) => Number.isInteger(parsed) && parsed > 0 && parsed <= MAX_PORT,
      requirement: `a port number from 1 to ${String(MAX_PORT)}`,
   },
   POSITIVE_COUNT_RULE: NumberRule = {
      isValid: (parsed) => Number.isInteger(parsed) && parsed > 0,
      requirement: 'a positive whole number',
   },
   POSITIVE_NUMBER_RULE: NumberRule = {
      isValid: (parsed) => Number.isFinite(parsed) && parsed > 0,
      requirement: 'a number above 0',
   },
   TIMEOUT_RULE: NumberRule = {
      isValid: POSITIVE_COUNT_RULE.isValid,
      requirement: 'a positive whole number of milliseconds',
   };

function parseNumberOption(
   value: string | undefined,
   field: string,
   rule: NumberRule,
): number | undefined {
   if (value === undefined) {
      return undefined;
   }
   // Number('') is 0, so an empty value has to be rejected before the rule sees it.
   const parsed = value.trim() === '' ? Number.NaN : Number(value);
   if (!rule.isValid(parsed)) {
      throw new CliUsageError(
         'validation-error',
         `--${field} must be ${rule.requirement}.`,
         {
            field,
            value,
         },
      );
   }
   return parsed;
}

/** Parses --timeout into milliseconds, rejecting anything that is not a positive integer. */
export function parseTimeoutMs(value: string | undefined): number | undefined {
   return parseNumberOption(value, 'timeout', TIMEOUT_RULE);
}

/** Parses a non-negative whole number option such as --tail or --idle-timeout. */
export function parseCountOption(
   value: string | undefined,
   field: string,
): number | undefined {
   return parseNumberOption(value, field, COUNT_RULE);
}

/** Parses a whole number option that must be at least 1, such as --limit. */
export function parsePositiveCountOption(
   value: string | undefined,
   field: string,
): number | undefined {
   return parseNumberOption(value, field, POSITIVE_COUNT_RULE);
}

/** Parses a decimal option that must be greater than 0, such as --zoom. */
export function parsePositiveNumberOption(
   value: string | undefined,
   field: string,
): number | undefined {
   return parseNumberOption(value, field, POSITIVE_NUMBER_RULE);
}

/** Parses --port, a TCP port number. */
export function parsePortOption(value: string | undefined): number | undefined {
   return parseNumberOption(value, 'port', PORT_RULE);
}

/**
 * Adapts a parser to Commander's option argument parser, for a command that runs outside
 * the shared output envelope. Commander then reports the error as a usage error.
 */
export function toOptionParser<Parsed>(
   parse: (value: string) => Parsed,
): (value: string) => Parsed {
   return (value) => {
      try {
         return parse(value);
      } catch (error) {
         if (error instanceof CliUsageError) {
            throw new InvalidArgumentError(error.message);
         }
         throw error;
      }
   };
}

/**
 * Parses an option whose value must be one of a schema's choices. The error lists the
 * choices, so the caller can fix the value without opening the help.
 */
export function parseChoiceOption<Choice extends string>(
   schema: ChoiceSchema<Choice>,
   value: string,
   field: string,
): Choice;
export function parseChoiceOption<Choice extends string>(
   schema: ChoiceSchema<Choice>,
   value: string | undefined,
   field: string,
): Choice | undefined;
export function parseChoiceOption<Choice extends string>(
   schema: ChoiceSchema<Choice>,
   value: string | undefined,
   field: string,
): Choice | undefined {
   if (value === undefined) {
      return undefined;
   }
   const parsed = schema.safeParse(value);
   if (parsed.success) {
      return parsed.data;
   }
   throw new CliUsageError(
      'validation-error',
      `--${field} "${value}" is not supported. Use one of: ${schema.options.join(', ')}.`,
      { field, value, supportedValues: [...schema.options] },
   );
}

/**
 * Builds a Commander option parser that accepts only the listed values, for an option
 * whose value selects a code path before the shared output envelope exists.
 */
export function toChoiceParser<Choice extends string>(
   choices: readonly Choice[],
   field: string,
): (value: string) => Choice {
   const schema: ChoiceSchema<Choice> = {
      options: choices,
      safeParse: (value) => {
         const match = choices.find((choice) => choice === value);
         return match === undefined ? { success: false } : { success: true, data: match };
      },
   };
   return toOptionParser((value) => parseChoiceOption(schema, value, field));
}
