import type {
   AxeRuleIndexEntry,
   TechniqueIndexEntry,
   UnifiedSearchRow,
} from '@a11ied/contracts';

import { getArtifacts, parseVersion } from '../artifacts/runtime.js';
import { createSearchQuery, normalizeText, scoreText, type SearchQuery } from './text.js';

type IdentifiedTechnique = TechniqueIndexEntry & { id: string };

/** An id match is what a person typing "G18" or "color-contrast" means. */
const ID_WEIGHT = 8,
   TITLE_WEIGHT = 6;
/** How many criterion ids a row's context lists before it counts the rest. */
const CONTEXT_CRITERIA_LIMIT = 3;
/**
 * Criterion scores add up across many fields, so an exact id match gets a score above any
 * of them: "a1 search color-contrast" lists the axe rule first.
 */
const EXACT_ID_SCORE = 100;

function scoreId(id: string, query: SearchQuery): number | undefined {
   if (normalizeText(id) === query.normalized) {
      return EXACT_ID_SCORE;
   }
   return scoreText(id, query, ID_WEIGHT);
}

function describeCriteria(criterionIds: readonly string[]): string {
   if (criterionIds.length === 0) {
      return 'No mapped criteria';
   }
   const hidden = criterionIds.length - CONTEXT_CRITERIA_LIMIT;
   const shown = criterionIds.slice(0, CONTEXT_CRITERIA_LIMIT).join(', ');
   if (hidden > 0) {
      return `WCAG ${shown}, and ${String(hidden)} more`;
   }
   return `WCAG ${shown}`;
}

function hasId(entry: TechniqueIndexEntry): entry is IdentifiedTechnique {
   return entry.id !== undefined;
}

function scoreTechnique(
   entry: IdentifiedTechnique,
   query: SearchQuery,
): UnifiedSearchRow | undefined {
   const idScore = scoreId(entry.id, query) ?? 0;
   const titleScore = scoreText(entry.title, query, TITLE_WEIGHT) ?? 0;
   if (idScore === 0 && titleScore === 0) {
      return undefined;
   }
   return {
      kind: entry.kind === 'failure' ? 'failure' : 'technique',
      id: entry.id,
      title: entry.title,
      score: Math.max(idScore, titleScore),
      context: describeCriteria(entry.criterionIds),
      matchedOn: idScore >= titleScore ? entry.id : entry.title,
   };
}

function scoreAxeRule(
   rule: AxeRuleIndexEntry,
   query: SearchQuery,
): UnifiedSearchRow | undefined {
   const score = scoreId(rule.ruleId, query);
   if (score === undefined) {
      return undefined;
   }
   return {
      kind: 'axe-rule',
      id: rule.ruleId,
      title: rule.ruleId,
      score,
      context: describeCriteria(rule.criterionIds),
      matchedOn: rule.ruleId,
   };
}

/**
 * Searches the W3C techniques, the failures, and the mapped axe rules. A technique that
 * has no id, one WCAG names only in prose, is left out because no lookup opens it.
 */
export function searchWcagReferences(
   query: string,
   options?: { version?: string; limit?: number },
): UnifiedSearchRow[] {
   const artifacts = getArtifacts(parseVersion(options?.version));
   const searchQuery = createSearchQuery(query);
   const techniques = [
      ...Object.values(artifacts.techniques),
      ...Object.values(artifacts.failures),
   ].filter((entry) => hasId(entry));

   return [
      ...techniques.map((entry) => scoreTechnique(entry, searchQuery)),
      ...Object.values(artifacts.axeRules).map((rule) => scoreAxeRule(rule, searchQuery)),
   ]
      .filter((row) => row !== undefined)
      .toSorted((left, right) => right.score - left.score)
      .slice(0, options?.limit);
}
