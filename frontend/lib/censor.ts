/** Censor: words a Short bleeps (or silences) and masks in its captions. Mirrors the server's
 * rules (`clip_edit/censor.py`) so the preview shows what the render does; the server checks
 * every word again against the clip's word timing. Type imports only: unit-tested with node. */
import type { PreviewCue } from "./caption-timing.ts";

export type CensorSound = "bleep" | "silence";

/** The censored words (their order `i` in one word timing track) and how they sound. */
export type CensorState = { sound: CensorSound; trackId: string | null; words: number[] };

export const NO_CENSOR: CensorState = { sound: "bleep", trackId: null, words: [] };
export const MAX_CENSORED_WORDS = 200;
export const PAD_SECONDS = 0.06;
/** A censored word is looked for in the captions within this distance of its own time. */
const MASK_SEARCH_SECONDS = 1.5;

export type SpokenWord = { i: number; start: number; end: number; text: string };

const LETTER = /[\p{L}\p{N}]/u;

/** A word for comparison: lower case, letters and digits only. */
export function fold(text: string): string {
  return [...text.toLocaleLowerCase()].filter((ch) => LETTER.test(ch)).join("");
}

/** `fuck,` → `f***,`: the first letter stays, the other letters become `*`, punctuation stays. */
export function maskWord(text: string): string {
  const chars = [...text];
  const letters = chars.filter((ch) => LETTER.test(ch)).length;
  let seen = 0;
  return chars
    .map((ch) => {
      if (!LETTER.test(ch)) return ch;
      seen += 1;
      return seen === 1 && letters > 1 ? ch : "*";
    })
    .join("");
}

type Span = { start: number; end: number; text: string };

/** Each censored word masks one matching word — the nearest in time, within 1.5 s. */
export function maskSpans<T extends Span>(spans: readonly T[], censored: readonly Span[]): T[] {
  const texts = spans.map((s) => s.text.split(/(\s+)/));
  for (const word of censored) {
    const target = fold(word.text);
    if (!target) continue;
    let best: { distance: number; index: number; position: number } | null = null;
    spans.forEach((span, index) => {
      const distance = Math.max(0, span.start - word.end, word.start - span.end);
      if (distance > MASK_SEARCH_SECONDS) return;
      for (let position = 0; position < texts[index].length; position += 2) {
        const token = texts[index][position];
        if (fold(token) === target && !token.includes("*")) {
          if (!best || distance < best.distance) best = { distance, index, position };
          break;
        }
      }
    });
    if (best) {
      const { index, position } = best;
      texts[index][position] = maskWord(texts[index][position]);
    }
  }
  return spans.map((span, index) => ({ ...span, text: texts[index].join("") }));
}

/** The preview's caption cues with the censored words masked (clip time, like the cues). */
export function maskCues(cues: readonly PreviewCue[], censored: readonly Span[]): PreviewCue[] {
  if (!censored.length) return [...cues];
  const flat = cues.flatMap((cue, c) => cue.lines.flatMap((line, l) => line.map((word, w) => ({ ...word, c, l, w }))));
  const masked = maskSpans(flat, censored);
  return cues.map((cue, c) => ({
    ...cue,
    lines: cue.lines.map((line, l) =>
      line.map((word, w) => ({ ...word, text: masked.find((m) => m.c === c && m.l === l && m.w === w)!.text })),
    ),
  }));
}

/** The censored words of `state` among the track's words (none when they are another track's). */
export function censoredWords(state: CensorState, words: readonly SpokenWord[] | null, trackId: string | null): SpokenWord[] {
  if (!words || !state.words.length || state.trackId !== trackId) return [];
  const wanted = new Set(state.words);
  return words.filter((w) => wanted.has(w.i));
}

/** Where the clip's audio is censored, in clip time: padded and merged, like the render. */
export function censorRanges(words: readonly { start: number; end: number }[], clipSeconds: number): [number, number][] {
  const spans = words
    .map((w): [number, number] => [Math.max(0, w.start - PAD_SECONDS), Math.min(clipSeconds, w.end + PAD_SECONDS)])
    .filter(([s, e]) => e > s)
    .sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const [s, e] of spans) {
    const last = merged[merged.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);
    else merged.push([s, e]);
  }
  return merged;
}

/** Censor or un-censor word `i` of track `trackId` (another track's words are replaced). */
export function toggleWord(state: CensorState, i: number, trackId: string): CensorState {
  const current = state.trackId === trackId ? state.words : [];
  const words = current.includes(i) ? current.filter((w) => w !== i) : [...current, i].sort((a, b) => a - b);
  if (words.length > MAX_CENSORED_WORDS) return state;
  return { ...state, trackId, words };
}

/** Every occurrence of the word `text` in the track (for "Censor every …"). */
export function sameWords(words: readonly SpokenWord[], text: string): number[] {
  const target = fold(text);
  return target ? words.filter((w) => fold(w.text) === target).map((w) => w.i) : [];
}

/** The request section, or null when nothing is censored. */
export function censorRequest(state: CensorState): { sound: CensorSound; track_id: string; words: number[] } | null {
  if (!state.words.length || !state.trackId) return null;
  return { sound: state.sound, track_id: state.trackId, words: [...new Set(state.words)].sort((a, b) => a - b) };
}

/** A stored version's censor section (as the editor holds it). */
export function censorFromConfiguration(configuration: Record<string, unknown> | null | undefined): CensorState {
  const section = configuration?.censor as { sound?: unknown; track_id?: unknown; words?: unknown } | undefined;
  if (!section || typeof section.track_id !== "string" || !Array.isArray(section.words)) return NO_CENSOR;
  const words = section.words.filter((w): w is number => Number.isInteger(w) && w >= 0);
  if (!words.length) return NO_CENSOR;
  return {
    sound: section.sound === "silence" ? "silence" : "bleep",
    trackId: section.track_id,
    words: [...new Set(words)].sort((a, b) => a - b),
  };
}

export const censorKey = (state: CensorState) => JSON.stringify(censorRequest(state));
