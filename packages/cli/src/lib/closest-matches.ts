import { distance } from 'fastest-levenshtein';

export interface MatchCandidate {
   id: string;
   /** Every spelling the lookup accepts for this candidate, such as an id and a slug. */
   spellings: readonly string[];
}

/** One typo is allowed per this many characters, so short ids need a near match. */
const CHARACTERS_PER_TYPO = 4,
   MAX_MATCHES = 3;

function getClosestDistance(key: string, candidate: MatchCandidate): number {
   return Math.min(
      ...candidate.spellings.map((spelling) => distance(key, spelling.toLowerCase())),
   );
}

/** Lists the ids of the candidates a mistyped lookup key most likely meant. */
export function listClosestMatches(
   lookupKey: string,
   candidates: readonly MatchCandidate[],
): string[] {
   const key = lookupKey.trim().toLowerCase(),
      maxTypos = Math.max(1, Math.floor(key.length / CHARACTERS_PER_TYPO));

   const matches = candidates
      .map((candidate) => ({
         id: candidate.id,
         typos: getClosestDistance(key, candidate),
      }))
      .filter((match) => match.typos <= maxTypos)
      .toSorted((left, right) => left.typos - right.typos);
   // A farther match next to a closer one is noise, such as 1.2.3 next to 1.4.3 for 143.
   const fewestTypos = matches[0]?.typos;

   return matches
      .filter((match) => match.typos === fewestTypos)
      .slice(0, MAX_MATCHES)
      .map((match) => match.id);
}
