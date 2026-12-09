/** Effects: zooms, flashes and shakes on the Short's timeline. Mirrors the server's rules and
 * math (`clip_edit/effects.py`) so the preview moves the picture the way the render does; the
 * server validates every effect again. Type imports only: unit-tested with node. */

export type EffectKind = "zoom" | "flash" | "shake";
export type ZoomStyle = "punch" | "smooth";
export type ShakeStrength = "light" | "strong";

/** One effect in the editor. `key` is local (never sent); a flash's `end` follows its start. */
export type EffectItem = {
  key: string;
  kind: EffectKind;
  start: number;
  end: number;
  level: number;
  x: number;
  y: number;
  style: ZoomStyle;
  strength: ShakeStrength;
};

export type EffectRequest =
  | { kind: "zoom"; start: number; end: number; level: number; x: number; y: number; style: ZoomStyle }
  | { kind: "flash"; at: number }
  | { kind: "shake"; start: number; end: number; strength: ShakeStrength };

export const MAX_EFFECTS = 40;
export const MIN_ZOOM_SECONDS = 0.3;
export const MIN_SHAKE_SECONDS = 0.2;
export const MAX_SHAKE_SECONDS = 5;
export const ZOOM_LEVELS = { min: 1.1, max: 2.5 } as const;
export const DEFAULT_ZOOM_LEVEL = 1.3;
const SMOOTH_EASE_SECONDS = 0.3;
const FLASH_RISE_SECONDS = 0.05;
const FLASH_FADE_SECONDS = 0.3;
export const FLASH_SECONDS = FLASH_RISE_SECONDS + FLASH_FADE_SECONDS;
const FLASH_PEAK = 0.85;
const SHAKE: Record<ShakeStrength, [zoom: number, amplitude: number]> = { light: [1.05, 0.012], strong: [1.1, 0.03] };
const SHAKE_HZ: [number, number] = [9, 11];
/** How long a new zoom or shake lasts when added at the playhead. */
export const NEW_LENGTH: Record<"zoom" | "shake", number> = { zoom: 1.5, shake: 0.6 };

export const EFFECT_LABELS: Record<EffectKind, string> = { zoom: "Zoom", flash: "Flash", shake: "Shake" };

const r2 = (v: number) => Math.round(v * 100) / 100;
const clip = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const inside = (t: number, start: number, end: number) => t >= start && t < end;

let counter = 0;
const newKey = () => `fx-${Date.now().toString(36)}-${(counter += 1)}`;

/** A new effect at `at` (Short time), fitted inside the Short. */
export function newEffect(kind: EffectKind, at: number, duration: number): EffectItem {
  const base = { key: newKey(), kind, level: DEFAULT_ZOOM_LEVEL, x: 0.5, y: 0.5, style: "smooth" as ZoomStyle, strength: "light" as ShakeStrength };
  if (kind === "flash") {
    const start = r2(clip(at, 0, Math.max(0, duration - 0.05)));
    return { ...base, start, end: r2(start + FLASH_SECONDS) };
  }
  const length = Math.min(NEW_LENGTH[kind], duration);
  const start = r2(clip(at, 0, Math.max(0, duration - length)));
  return { ...base, start, end: r2(Math.min(duration, start + length)) };
}

/** Why an effect cannot render as it is, or null (the editor words it, with the limits above). */
export type EffectProblem = "startOutside" | "pastEnd" | "zoomTooShort" | "zoomLevel" | "shakeLength" | "zoomOverlap" | "shakeOverlap";
export function effectProblem(effect: EffectItem, all: readonly EffectItem[], duration: number): EffectProblem | null {
  if (effect.start < 0 || effect.start >= duration) return "startOutside";
  if (effect.kind === "flash") return null;
  const length = effect.end - effect.start;
  if (effect.end > duration + 0.05) return "pastEnd";
  if (effect.kind === "zoom") {
    if (length < MIN_ZOOM_SECONDS - 1e-6) return "zoomTooShort";
    if (effect.level < ZOOM_LEVELS.min || effect.level > ZOOM_LEVELS.max) return "zoomLevel";
  }
  if (effect.kind === "shake" && (length < MIN_SHAKE_SECONDS - 1e-6 || length > MAX_SHAKE_SECONDS + 1e-6)) return "shakeLength";
  const overlap = all.some((o) => o.key !== effect.key && o.kind === effect.kind && o.start < effect.end && effect.start < o.end);
  if (overlap) return effect.kind === "zoom" ? "zoomOverlap" : "shakeOverlap";
  return null;
}

export function effectsInvalid(effects: readonly EffectItem[], duration: number): boolean {
  return effects.length > MAX_EFFECTS || effects.some((e) => effectProblem(e, effects, duration) !== null);
}

/** The request section: only what the server needs, sorted like the server sorts it. */
export function effectsRequest(effects: readonly EffectItem[]): { items: EffectRequest[] } | null {
  if (!effects.length) return null;
  const sorted = [...effects].sort((a, b) => a.start - b.start || a.kind.localeCompare(b.kind) || a.end - b.end);
  return {
    items: sorted.map((e): EffectRequest => {
      if (e.kind === "flash") return { kind: "flash", at: r2(e.start) };
      if (e.kind === "zoom") return { kind: "zoom", start: r2(e.start), end: r2(e.end), level: r2(e.level), x: r2(e.x), y: r2(e.y), style: e.style };
      return { kind: "shake", start: r2(e.start), end: r2(e.end), strength: e.strength };
    }),
  };
}

type Stored = { kind?: string; at?: number; start?: number; end?: number; level?: number; x?: number; y?: number; style?: string; strength?: string };

/** A stored version's effects, back in the editor. */
export function effectsFromConfiguration(configuration: Record<string, unknown> | null | undefined): EffectItem[] {
  const section = configuration?.effects as { items?: Stored[] } | undefined;
  if (!section || !Array.isArray(section.items)) return [];
  return section.items.flatMap((item): EffectItem[] => {
    const base = { key: newKey(), level: item.level ?? DEFAULT_ZOOM_LEVEL, x: item.x ?? 0.5, y: item.y ?? 0.5, style: (item.style === "punch" ? "punch" : "smooth") as ZoomStyle, strength: (item.strength === "strong" ? "strong" : "light") as ShakeStrength };
    if (item.kind === "flash" && typeof item.at === "number") return [{ ...base, kind: "flash", start: item.at, end: r2(item.at + FLASH_SECONDS) }];
    if ((item.kind === "zoom" || item.kind === "shake") && typeof item.start === "number" && typeof item.end === "number")
      return [{ ...base, kind: item.kind, start: item.start, end: item.end }];
    return [];
  });
}

/** Compares settings regardless of local keys and order. */
export const effectsKey = (effects: readonly EffectItem[]) => JSON.stringify(effectsRequest(effects));

// --- What the picture does at a moment (the preview) ----------------------------------------

function zoomShape(e: EffectItem, t: number): number {
  if (e.style === "punch") return inside(t, e.start, e.end) ? 1 : 0;
  const ease = Math.min(SMOOTH_EASE_SECONDS, (e.end - e.start) / 2);
  const ramp = clip((t - e.start) / ease, 0, 1) * clip((e.end - t) / ease, 0, 1);
  return (1 - Math.cos(Math.PI * ramp)) / 2;
}

/** The visible part of the frame at `t` (fractions: left, top, and the zoom), and how white
 * the flash makes it (0–1). The same formulas as the render's `zoompan` and `eq`. */
export function pictureAt(effects: readonly EffectItem[], t: number): { zoom: number; left: number; top: number; flash: number } {
  let zoom = 0;
  let cx = 0.5;
  let cy = 0.5;
  let shakeZoom = 0;
  let flash = 0;
  for (const e of effects) {
    if (e.kind === "zoom") {
      zoom += (e.level - 1) * zoomShape(e, t);
      if (inside(t, e.start, e.end)) {
        cx += e.x - 0.5;
        cy += e.y - 0.5;
      }
    } else if (e.kind === "shake" && inside(t, e.start, e.end)) {
      const [z, amplitude] = SHAKE[e.strength];
      shakeZoom += z - 1;
      cx += amplitude * Math.sin(2 * Math.PI * SHAKE_HZ[0] * t);
      cy += amplitude * Math.cos(2 * Math.PI * SHAKE_HZ[1] * t);
    } else if (e.kind === "flash") {
      flash += clip((t - e.start) / FLASH_RISE_SECONDS, 0, 1) * clip(1 - (t - e.start - FLASH_RISE_SECONDS) / FLASH_FADE_SECONDS, 0, 1);
    }
  }
  const z = 1 + Math.max(zoom, shakeZoom);
  return {
    zoom: z,
    left: clip(cx - 1 / (2 * z), 0, 1 - 1 / z),
    top: clip(cy - 1 / (2 * z), 0, 1 - 1 / z),
    flash: FLASH_PEAK * Math.min(1, flash),
  };
}

/** The CSS transform that shows that part of the frame (origin at the top left). */
export function pictureTransform(p: { zoom: number; left: number; top: number }): string {
  if (p.zoom <= 1.0001) return "";
  return `scale(${p.zoom.toFixed(4)}) translate(${(-p.left * 100).toFixed(3)}%, ${(-p.top * 100).toFixed(3)}%)`;
}

/** An effect's name ("Zoom 1.5×", "Flash", "Strong shake") — for lists, summaries and the
 * timeline — in the words given (the editor's `effects.names`). */
export type EffectNames = { zoom: (level: string) => string; flash: string; shake: string; strongShake: string };
export function effectName(e: EffectItem, names: EffectNames): string {
  if (e.kind === "zoom") return names.zoom(e.level.toFixed(1));
  if (e.kind === "shake") return e.strength === "strong" ? names.strongShake : names.shake;
  return names.flash;
}
