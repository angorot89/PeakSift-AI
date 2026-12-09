// Find Clips (pure rules, no React): what to say when nothing was found, and how a result
// describes its match — as kinds and data; the screen words them. Unit-tested with node --test.

export const FIND_CLIPS_QUERY_MAX = 200;
export const FIND_CLIPS_QUERY_MIN = 2;

export type FoundMatch = { matched: string[]; related: string[] };

export type MatchSummary =
  | { kind: "heard"; matched: string[]; related: string[] }
  | { kind: "related"; related: string[] }
  | null;

/** What a result is based on: the words heard (and related ones), only related ones, or nothing. */
export function matchSummary(result: FoundMatch): MatchSummary {
  if (result.matched.length) return { kind: "heard", matched: result.matched, related: result.related };
  return result.related.length ? { kind: "related", related: result.related } : null;
}

/** Why a search came back empty: no searchable word, or nothing matched the words looked for. */
export function emptySearch(terms: string[], related: string[]): { kind: "noTerms" } | { kind: "noMatch"; words: string[] } {
  if (!terms.length) return { kind: "noTerms" };
  return { kind: "noMatch", words: [...terms, ...related] };
}

/** A request is searchable once it has two real characters. */
export function canSearch(query: string): boolean {
  return query.trim().length >= FIND_CLIPS_QUERY_MIN;
}
