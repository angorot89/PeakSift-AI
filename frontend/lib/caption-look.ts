/** Caption extras: the caption size, hiding punctuation, and big words the creator picks. Mirrors
 * the server (`clip_edit/caption_look.py`): big words are positions in the captions' own word
 * timing track, and the server's caption preview lays lines out with all of it. Type imports
 * only: unit-tested with node. */
import type { PreviewCue } from "./caption-timing.ts";

export type CaptionSize = "small" | "medium" | "large";
export type LookState = { size: CaptionSize; hidePunctuation: boolean; trackId: string | null; bigWords: number[] };
export const DEFAULT_LOOK: LookState = { size: "medium", hidePunctuation: false, trackId: null, bigWords: [] };
export const SIZE_SCALE: Record<CaptionSize, number> = { small: 0.85, medium: 1, large: 1.15 };
export const CAPTION_SIZES: readonly CaptionSize[] = ["small", "medium", "large"];
/** A big word's size relative to the caption's (the server's `BIG_WORD_SCALE`). */
export const BIG_WORD_SCALE = 1.3;
export const MAX_BIG_WORDS = 60;
const PUNCTUATION = ".,!?;:…،؛؟¡¿\"“”«»„()[]";

/** `huge!` → `huge`, `«wow»` → `wow`; apostrophes and hyphens stay. */
export function stripPunctuation(text: string): string {
  const chars = [...text];
  let a = 0;
  let b = chars.length;
  while (a < b && PUNCTUATION.includes(chars[a])) a += 1;
  while (b > a && PUNCTUATION.includes(chars[b - 1])) b -= 1;
  return chars.slice(a, b).join("");
}

/** The preview's cues with punctuation hidden again after the editor's own changes (fixed
 * words keep the creator's text, which may carry punctuation; the render strips it last). */
export function hidePunctuation(cues: readonly PreviewCue[]): PreviewCue[] {
  return cues.flatMap((cue) => {
    const lines = cue.lines
      .map((line) => line.flatMap((word) => {
        const text = stripPunctuation(word.text);
        return text ? [{ ...word, text }] : [];
      }))
      .filter((line) => line.length);
    return lines.length ? [{ ...cue, lines }] : [];
  });
}

/** Big words of `trackId` (none when the state names another track's words). */
export function bigWordsOf(state: LookState, trackId: string | null): number[] {
  return trackId && state.trackId === trackId ? state.bigWords : [];
}

/** Adds or removes word `i` of track `trackId` from the big words. */
export function toggleBigWord(state: LookState, i: number, trackId: string): LookState {
  const words = bigWordsOf(state, trackId);
  if (words.includes(i)) return { ...state, trackId, bigWords: words.filter((w) => w !== i) };
  if (words.length >= MAX_BIG_WORDS) return state;
  return { ...state, trackId, bigWords: [...words, i].sort((a, b) => a - b) };
}

export type LookRequest = { size: CaptionSize; hide_punctuation: boolean; track_id?: string; big_words?: number[] };

/** The request section for these captions, or null when everything is the default. Big words
 * go only with word-synced captions of their own track (`trackId`, null otherwise). */
export function lookRequest(state: LookState, trackId: string | null): LookRequest | null {
  const big = bigWordsOf(state, trackId);
  if (state.size === "medium" && !state.hidePunctuation && !big.length) return null;
  return {
    size: state.size,
    hide_punctuation: state.hidePunctuation,
    ...(big.length && trackId ? { track_id: trackId, big_words: big } : {}),
  };
}

/** A stored version's caption extras (as the editor holds them). */
export function lookFromConfiguration(configuration: Record<string, unknown> | null | undefined): LookState {
  const section = configuration?.caption_look as Record<string, unknown> | undefined;
  if (!section || typeof section !== "object") return DEFAULT_LOOK;
  const size = section.size === "small" || section.size === "large" ? section.size : "medium";
  const big = Array.isArray(section.big_words) ? section.big_words.filter((i): i is number => Number.isInteger(i)) : [];
  return {
    size,
    hidePunctuation: section.hide_punctuation === true,
    trackId: typeof section.track_id === "string" && big.length ? section.track_id : null,
    bigWords: big,
  };
}

export const lookKey = (state: LookState) => JSON.stringify(lookRequest(state, state.trackId));

export type LookPart = "largeCaptions" | "smallCaptions" | "bigWords" | "noPunctuation";

/** What a version's summary says about its caption extras ("Large captions · Big words"), as
 * kinds the editor words; none for the default look. */
export function lookParts(state: LookState): LookPart[] {
  const parts: LookPart[] = [];
  if (state.size !== "medium") parts.push(state.size === "large" ? "largeCaptions" : "smallCaptions");
  if (state.bigWords.length) parts.push("bigWords");
  if (state.hidePunctuation) parts.push("noPunctuation");
  return parts;
}
