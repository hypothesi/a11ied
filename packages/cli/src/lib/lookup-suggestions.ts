import type * as Core from '@a11ied/core';
import { listClosestMatches, type MatchCandidate } from './closest-matches.js';

type CoreModule = typeof Core;
type LookupResult = Record<string, unknown>;

/** Matches a criterion id typed without its dots, such as 143 for 1.4.3. */
const DOT_PATTERN = /\./gu;

function isNotFound(
   core: CoreModule,
   error: unknown,
   code: string,
): error is Core.CliUsageError {
   return error instanceof core.CliUsageError && error.code === code;
}

function formatChoices(choices: readonly string[]): string {
   return choices.map((choice) => `"${choice}"`).join(', ');
}

function toCriterionCandidate(criterion: { id: string; slug: string }): MatchCandidate {
   return {
      id: criterion.id,
      spellings: [criterion.id, criterion.id.replace(DOT_PATTERN, ''), criterion.slug],
   };
}

function buildCriterionNotFound(
   core: CoreModule,
   lookupKey: string,
   version: string,
): Core.CliUsageError {
   const { criteria } = core.listWcagCriteria(undefined, version);
   const suggestions = listClosestMatches(
      lookupKey,
      criteria.map((criterion) => toCriterionCandidate(criterion)),
   );
   const titles = new Map(criteria.map((criterion) => [criterion.id, criterion.title]));
   const labels = suggestions.map((id) => `${id} ${titles.get(id) ?? ''}`.trim());
   let nextStep =
      'Run "a1 wcag criteria" to list them, or "a1 search <words>" to find one by topic.';
   if (labels.length > 0) {
      nextStep = `Did you mean ${labels.join(', or ')}?`;
   }
   return new core.CliUsageError(
      'criterion-not-found',
      `No WCAG ${version} criterion matches "${lookupKey}". ${nextStep}`,
      { lookupKey, suggestions },
   );
}

/**
 * Runs a criterion lookup. A key that names no criterion fails with the closest ids, so a
 * typo such as 1.4.33 or contrast-minimun points at the criterion that was meant.
 */
export async function withCriterionSuggestions<Result = LookupResult>(
   core: CoreModule,
   lookup: { lookupKey: string; version: string },
   build: () => Result | Promise<Result>,
): Promise<Result> {
   try {
      return await build();
   } catch (error) {
      if (!isNotFound(core, error, 'criterion-not-found')) {
         throw error;
      }
      throw buildCriterionNotFound(core, lookup.lookupKey, lookup.version);
   }
}

function listPatternSuggestions(
   core: CoreModule,
   lookupKey: string,
   error: Core.CliUsageError,
): string[] {
   const { patterns } = core.listApgPatternSummaries();
   const closest = listClosestMatches(
      lookupKey,
      patterns.map((pattern) => ({
         id: pattern.id,
         spellings: [pattern.id, pattern.title],
      })),
   );
   const contained = error.details?.suggestions;

   if (!Array.isArray(contained)) {
      return closest;
   }
   return [...new Set([...closest, ...contained.map(String)])];
}

/**
 * Runs a pattern or example lookup. A name that matches neither fails with the closest
 * pattern ids as well as the ones that contain the name.
 */
export async function withPatternSuggestions(
   core: CoreModule,
   lookupKey: string,
   build: () => LookupResult | Promise<LookupResult>,
): Promise<LookupResult> {
   try {
      return await build();
   } catch (error) {
      if (!isNotFound(core, error, 'pattern-not-found')) {
         throw error;
      }
      const suggestions = listPatternSuggestions(core, lookupKey, error);
      let nextStep = 'Run "a1 pattern" to list the patterns.';
      if (suggestions.length > 0) {
         nextStep = `Did you mean ${formatChoices(suggestions)}?`;
      }
      const message = `No ARIA pattern or example named "${lookupKey}". ${nextStep}`;
      throw new core.CliUsageError('pattern-not-found', message, {
         lookupKey,
         suggestions,
      });
   }
}
