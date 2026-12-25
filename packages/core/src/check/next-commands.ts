import type { AxeRunResult } from '@a11ied/contracts';
import { findApgExamplesByRole } from '@a11ied/wcag-engine';

import { isPageUrl } from '../driver/virtual-playwright-host.js';
import { isHttpUrl } from '../targets/parse.js';
import type { CheckCriterion } from './criteria-rollup.js';

const SHELL_SAFE_ARGUMENT = /^[\w@%+=:,./~-]+$/u;

/**
 * Quotes a value for a POSIX shell when it has a character the shell acts on, such as the
 * `&` in a URL's query string. A printed command is pasted into a shell as it is.
 */
export function quoteShellArgument(value: string): string {
   return SHELL_SAFE_ARGUMENT.test(value)
      ? value
      : `'${value.replaceAll("'", String.raw`'\''`)}'`;
}

/**
 * The commands that continue from a checked page. A command is left out when it cannot
 * open the page: `a1 sr walk` takes only an http(s) URL, and inline HTML has no address.
 * The walk uses the simulated reader, because without --sr the command starts VoiceOver
 * on a Mac that is set up for it, and a printed hint must not take over the keyboard.
 */
export function buildPageFollowUpCommands(target: string): {
   audit?: string;
   walk?: string;
} {
   const quoted = quoteShellArgument(target);
   return {
      ...(isPageUrl(target) ? { audit: `a1 audit init ${quoted} --page` } : {}),
      ...(isHttpUrl(target) ? { walk: `a1 sr walk ${quoted} --sr virtual` } : {}),
   };
}

/** How many pattern suggestions to add, so the list stays short enough to read. */
const MAX_PATTERN_SUGGESTIONS = 3;

function dedupe(values: string[]): string[] {
   return [...new Set(values)];
}

function needsManualEvidence(criteria: CheckCriterion[]): boolean {
   return criteria.some(
      (criterion) =>
         criterion.relevance === 'relevant' &&
         (criterion.testMethod === 'manual' || criterion.testMethod === 'hybrid'),
   );
}

/**
 * Suggests the ARIA patterns that document the roles this page actually uses.
 *
 * The link between a criterion and a pattern is not stored anywhere, because W3C
 * publishes no such mapping and a11ied does not invent one. This is derived from the page
 * in front of the user instead: a role in its accessibility tree, looked up in the APG's
 * own example index.
 */
function buildPatternCommands(roles: string[]): string[] {
   return roles
      .filter((role) => findApgExamplesByRole(role).length > 0)
      .slice(0, MAX_PATTERN_SUGGESTIONS)
      .map((role) => `a1 pattern role ${role}`);
}

/**
 * Lists the commands to run next: `a1 wcag rule <id>` for each failing axe rule, `a1 sr
 * walk <target>` when a relevant criterion still needs a person to test it, and `a1
 * pattern role <role>` for the ARIA roles the page uses that the APG documents.
 */
export function buildNextCommands(args: {
   axe: AxeRunResult;
   criteria: CheckCriterion[];
   target: string;
   roles?: string[];
}): string[] {
   const commands = dedupe(args.axe.violations.map((rule) => rule.id)).map(
      (ruleId) => `a1 wcag rule ${ruleId}`,
   );

   const { walk } = buildPageFollowUpCommands(args.target);
   if (walk !== undefined && needsManualEvidence(args.criteria)) {
      commands.push(walk);
   }

   commands.push(...buildPatternCommands(args.roles ?? []));

   return commands;
}
