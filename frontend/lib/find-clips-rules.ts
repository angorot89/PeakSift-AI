// Find Clips (pure rules, no React): what to say when nothing was found, and how a result
// describes its match — as kinds and data; the screen words them. Unit-tested with node --test.

export const FIND_CLIPS_QUERY_MAX = 200;
export const FIND_CLIPS_QUERY_MIN = 2;

export type FoundMatch = { matched: string[]; related: string[] };

type SearchPage = { offset: number; limit: number; total: number };

export function resultPages({ offset, limit, total }: SearchPage) {
  return {
    previous: offset > 0 ? Math.max(0, offset - limit) : null,
    next: offset + limit < total ? offset + limit : null,
    first: offset + 1,
    last: Math.min(total, offset + limit),
  };
}

/** Reuse even an empty expansion so paging never re-runs the model. */
export function searchParams(query: string, related: boolean, page?: { offset: number; chronological: boolean; terms: string[] }) {
  const params = new URLSearchParams({ q: query, related: String(related) });
  if (page) {
    params.set("offset", String(page.offset));
    params.set("chronological", String(page.chronological));
    params.set("expansion", page.terms.join(","));
  }
  return params;
}

/** Keep transcript spelling and order. A search for "laughed" might have found "laughing". */
export function spokenMatches(lines: FoundMatch[]): FoundMatch {
  return {
    matched: [...new Set(lines.flatMap((line) => line.matched))],
    related: [...new Set(lines.flatMap((line) => line.related))],
  };
}

/** Split on the same Unicode word boundaries as the server, keeping all punctuation intact. */
export function highlightedWords(line: FoundMatch & { text: string }) {
  const heard = new Set([...line.matched, ...line.related]);
  return line.text.split(/([\p{L}\p{N}]+)/u).filter(Boolean).map((text) => ({ text, highlight: heard.has(text) }));
}

/** The player seeks relative to the moment. Transcript lines keep absolute source times. */
export function momentClock(start: number, end: number) {
  const seconds = end - start;
  const clamp = (t: number) => Math.max(0, Math.min(seconds, t));
  return { seconds, toShort: (t: number) => clamp(t - start), toClip: (t: number) => start + clamp(t) };
}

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
