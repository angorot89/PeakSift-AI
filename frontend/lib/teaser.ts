/** The hook clip (teaser): a 1–5 s range of the clip that plays first, as the start of the
 * Short's timeline. Mirrors the server (`clip_edit/teaser.py`); the editor's preview plays the
 * teaser, then the (tightened) clip. Type imports only: unit-tested with node. */
import type { PreviewCue } from "./caption-timing.ts";

export type Teaser = { start: number; end: number };
export const MIN_TEASER_SECONDS = 1;
export const MAX_TEASER_SECONDS = 5;
export const TEASER_LENGTHS = [2, 3, 4, 5];
const r2 = (v: number) => Math.round(v * 100) / 100;

export const teaserSeconds = (t: Teaser | null) => (t ? r2(t.end - t.start) : 0);

/** A teaser of `length` seconds starting at `start` (clip time), fitted inside the clip. */
export function teaserAt(start: number, length: number, clipSeconds: number): Teaser {
  const len = Math.min(length, clipSeconds);
  const s = Math.min(Math.max(0, start), Math.max(0, clipSeconds - len));
  return { start: r2(s), end: r2(s + len) };
}

/** Why the teaser cannot render (the server's rules), or null. */
export function teaserProblem(t: Teaser | null, clipSeconds: number): string | null {
  if (!t) return null;
  const length = t.end - t.start;
  if (t.start < 0 || length <= 0) return "The teaser must end after it starts.";
  if (length < MIN_TEASER_SECONDS - 1e-6 || length > MAX_TEASER_SECONDS + 1e-6) return "A teaser lasts 1 to 5 seconds.";
  if (t.end > clipSeconds + 0.05) return "The teaser ends after the end of the clip.";
  return null;
}

export const teaserRequest = (t: Teaser | null) => (t ? { start: r2(t.start), end: r2(t.end) } : null);

export function teaserFromConfiguration(configuration: Record<string, unknown> | null | undefined): Teaser | null {
  const section = configuration?.teaser as { start?: unknown; end?: unknown } | undefined;
  if (!section || typeof section.start !== "number" || typeof section.end !== "number") return null;
  return { start: section.start, end: section.end };
}

export const teaserKey = (t: Teaser | null) => JSON.stringify(teaserRequest(t));

/** Caption cues on the Short's timeline with a teaser: the teaser's own words first (copied and
 * clipped to it), then every cue at its usual place moved by the teaser's length. `place` maps
 * a clip time onto the Short's timeline without the teaser (Tighten), or is the identity. */
export function teaserCues(cues: readonly PreviewCue[], teaser: Teaser, place: (t: number) => number, keep: (cue: PreviewCue) => boolean): PreviewCue[] {
  const shift = teaserSeconds(teaser);
  const first: PreviewCue[] = [];
  for (const cue of cues) {
    if (cue.end <= teaser.start || cue.start >= teaser.end) continue;
    const at = (t: number) => Math.min(shift, Math.max(0, t - teaser.start));
    first.push({
      ...cue,
      start: at(cue.start),
      end: at(cue.end),
      lines: cue.lines.map((line) => line.map((word) => ({ ...word, start: at(word.start), end: at(word.end) }))),
    });
  }
  const rest = cues.filter(keep).map((cue) => ({
    ...cue,
    start: shift + place(cue.start),
    end: shift + place(cue.end),
    lines: cue.lines.map((line) => line.map((word) => ({ ...word, start: shift + place(word.start), end: shift + place(word.end) }))),
  }));
  return [...first.filter((c) => c.end - c.start > 0.001), ...rest];
}
