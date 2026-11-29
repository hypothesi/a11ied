const SUFFIX_IES_LENGTH = 3;
const SUFFIX_ES_LENGTH = 2;

/** Lowercases and strips punctuation, so "focus-order" and "Focus Order" agree. */
export function normalizeText(value: string): string {
   return value
      .toLowerCase()
      .replaceAll(/[^a-z0-9]+/gu, ' ')
      .trim();
}

/** Folds a common English plural, so "buttons" matches a field that says "button". */
export function normalizeToken(value: string): string {
   const normalized = normalizeText(value);
   if (normalized.endsWith('ies') && normalized.length > SUFFIX_IES_LENGTH) {
      return `${normalized.slice(0, -SUFFIX_IES_LENGTH)}y`;
   }
   if (normalized.endsWith('es') && normalized.length > SUFFIX_IES_LENGTH) {
      return normalized.slice(0, -SUFFIX_ES_LENGTH);
   }
   if (normalized.endsWith('s') && normalized.length > SUFFIX_ES_LENGTH) {
      return normalized.slice(0, -1);
   }
   return normalized;
}

export function tokenize(value: string): string[] {
   return normalizeText(value)
      .split(/\s+/u)
      .map((token) => normalizeToken(token))
      .filter((token) => token.length > 0);
}

const PHRASE_BONUS = 0.5;
const TOFIX_PRECISION = 4;

export interface SearchQuery {
   tokens: string[];
   normalized: string;
}

export function createSearchQuery(query: string): SearchQuery {
   return { tokens: tokenize(query), normalized: normalizeText(query) };
}

/**
 * Scores one field value against a query: the share of query tokens it contains, plus a
 * bonus when it contains the whole phrase, times the field's weight. Undefined means no
 * match.
 */
export function scoreText(
   value: string,
   query: SearchQuery,
   weight: number,
): number | undefined {
   if (value.trim().length === 0) {
      return undefined;
   }
   const fieldTokens = tokenize(value);
   const matchedCount = query.tokens.filter((token) =>
      fieldTokens.includes(token),
   ).length;
   const includesPhrase = normalizeText(value).includes(query.normalized);

   if (matchedCount === 0 && !includesPhrase) {
      return undefined;
   }
   const phraseBonus = includesPhrase ? PHRASE_BONUS : 0;
   const raw = weight * (matchedCount / Math.max(query.tokens.length, 1) + phraseBonus);
   return Number(raw.toFixed(TOFIX_PRECISION));
}
