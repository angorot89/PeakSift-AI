/** Caption corrections: the creator's own text for words the recognizer got wrong. Mirrors the
 * server (`clip_edit/corrections.py`): words are positions `i` in one word timing track, each
 * replaces the nearest matching word in the captions (punctuation kept). Only the captions
 * change. Type imports only: unit-tested with node. */
import type { PreviewCue } from "./caption-timing.ts";
import { fold, type SpokenWord } from "./censor.ts";

export type CorrectionsState = { trackId: string | null; words: Record<number, string> };
export const NO_CORRECTIONS: CorrectionsState = { trackId: null, words: {} };
export const MAX_CORRECTIONS = 300;
export const MAX_TEXT_CHARS = 40;
const SEARCH_SECONDS = 1.5;
const TRAILING = /[.,!?;:…،؟]+$/u;

/** The server's cleaning: whitespace collapsed. */
export const cleanText = (text: string) => text.split(/\s+/).filter(Boolean).join(" ");

/** Why a correction cannot be used (empty, or longer than `MAX_TEXT_CHARS`), or null. */
export type TextProblem = "empty" | "tooLong";
export function textProblem(text: string): TextProblem | null {
  const clean = cleanText(text);
  if (!clean) return "empty";
  if ([...clean].length > MAX_TEXT_CHARS) return "tooLong";
  return null;
}

function keepPunctuation(token: string, replacement: string): string {
  const tail = token.match(TRAILING)?.[0] ?? "";
  return tail && !replacement.endsWith(tail) ? replacement + tail : replacement;
}

type Span = { start: number; end: number; text: string };
export type CorrectedWord = { start: number; end: number; text: string; replacement: string };

/** Each corrected word replaces one matching word — the nearest in time, within 1.5 s. */
export function correctSpans<T extends Span>(spans: readonly T[], corrected: readonly CorrectedWord[]): T[] {
  const texts = spans.map((s) => s.text.split(/(\s+)/));
  const done = new Set<string>();
  for (const word of corrected) {
    const target = fold(word.text);
    if (!target) continue;
    let best: { distance: number; index: number; position: number } | null = null;
    spans.forEach((span, index) => {
      const distance = Math.max(0, span.start - word.end, word.start - span.end);
      if (distance > SEARCH_SECONDS) return;
      for (let position = 0; position < texts[index].length; position += 2) {
        if (done.has(`${index}:${position}`)) continue;
        if (fold(texts[index][position]) === target) {
          if (!best || distance < best.distance) best = { distance, index, position };
          break;
        }
      }
    });
    if (best) {
      const { index, position } = best;
      texts[index][position] = keepPunctuation(texts[index][position], word.replacement);
      done.add(`${index}:${position}`);
    }
  }
  return spans.map((span, index) => ({ ...span, text: texts[index].join("") }));
}

/** The preview's caption cues with the corrections applied (clip time, like the cues). */
export function correctCues(cues: readonly PreviewCue[], corrected: readonly CorrectedWord[]): PreviewCue[] {
  if (!corrected.length) return [...cues];
  const flat = cues.flatMap((cue, c) => cue.lines.flatMap((line, l) => line.map((word, w) => ({ ...word, c, l, w }))));
  const fixed = correctSpans(flat, corrected);
  const at = new Map(fixed.map((f) => [`${f.c}:${f.l}:${f.w}`, f.text]));
  return cues.map((cue, c) => ({
    ...cue,
    lines: cue.lines.map((line, l) => line.map((word, w) => ({ ...word, text: at.get(`${c}:${l}:${w}`) ?? word.text }))),
  }));
}

/** The corrected words of `state` among the track's words (none when another track's). */
export function correctedWords(state: CorrectionsState, words: readonly SpokenWord[] | null, trackId: string | null): (SpokenWord & { replacement: string })[] {
  if (!words || state.trackId !== trackId) return [];
  return words.flatMap((w) => (state.words[w.i] !== undefined ? [{ ...w, replacement: cleanText(state.words[w.i]) }] : []));
}

/** Sets (or, with an empty text, removes) the correction of word `i` of track `trackId`. */
export function setCorrection(state: CorrectionsState, i: number, text: string | null, trackId: string): CorrectionsState {
  const words = state.trackId === trackId ? { ...state.words } : {};
  if (text === null || !cleanText(text)) delete words[i];
  else {
    if (words[i] === undefined && Object.keys(words).length >= MAX_CORRECTIONS) return state;
    words[i] = text;
  }
  return { trackId, words };
}

/** The request section, or null when nothing is corrected (or a correction is not usable). */
export function correctionsRequest(state: CorrectionsState): { track_id: string; words: { i: number; text: string }[] } | null {
  const entries = Object.entries(state.words)
    .map(([i, text]) => ({ i: Number(i), text: cleanText(text) }))
    .filter((w) => w.text)
    .sort((a, b) => a.i - b.i);
  if (!entries.length || !state.trackId) return null;
  return { track_id: state.trackId, words: entries };
}

export function correctionsInvalid(state: CorrectionsState): boolean {
  return Object.values(state.words).some((text) => textProblem(text) !== null);
}

/** A stored version's corrections (as the editor holds them). */
export function correctionsFromConfiguration(configuration: Record<string, unknown> | null | undefined): CorrectionsState {
  const section = configuration?.corrections as { track_id?: unknown; words?: unknown } | undefined;
  if (!section || typeof section.track_id !== "string" || !Array.isArray(section.words)) return NO_CORRECTIONS;
  const words: Record<number, string> = {};
  for (const item of section.words as { i?: unknown; text?: unknown }[]) {
    if (Number.isInteger(item.i) && typeof item.text === "string") words[item.i as number] = item.text;
  }
  return Object.keys(words).length ? { trackId: section.track_id, words } : NO_CORRECTIONS;
}

export const correctionsKey = (state: CorrectionsState) => JSON.stringify(correctionsRequest(state));
