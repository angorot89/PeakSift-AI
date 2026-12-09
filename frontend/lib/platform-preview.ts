import { joinList } from "./format.ts";
/** Platform preview: where each app draws its own buttons and text over a Short, so the creator
 * can see what they cover. Editor only — nothing here is rendered into the video. The zones are
 * approximate (they change with the device and the app's version) and are said to be. Type
 * imports only: unit-tested with node. */

export type Platform = "tiktok" | "shorts" | "reels";
export type PlatformChoice = Platform | "off";

/** A part of the frame, in fractions (x right, y down). */
export type Zone = { x0: number; y0: number; x1: number; y1: number };

export type PlatformLayout = {
  name: string;
  /** The top bar (tabs, search). */
  top: Zone;
  /** The column of buttons on the right. */
  rail: Zone;
  /** The account name, description and sound line. */
  text: Zone;
  /** The app's navigation bar, when it is drawn over the video. */
  nav: Zone | null;
};

export const PLATFORMS: Record<Platform, PlatformLayout> = {
  tiktok: {
    name: "TikTok",
    top: { x0: 0, y0: 0, x1: 1, y1: 0.08 },
    rail: { x0: 0.85, y0: 0.42, x1: 1, y1: 0.86 },
    text: { x0: 0, y0: 0.76, x1: 0.8, y1: 0.92 },
    nav: { x0: 0, y0: 0.93, x1: 1, y1: 1 },
  },
  shorts: {
    name: "YouTube Shorts",
    top: { x0: 0, y0: 0, x1: 1, y1: 0.07 },
    rail: { x0: 0.85, y0: 0.46, x1: 1, y1: 0.9 },
    text: { x0: 0, y0: 0.8, x1: 0.82, y1: 0.93 },
    nav: null,
  },
  reels: {
    name: "Instagram Reels",
    top: { x0: 0, y0: 0, x1: 1, y1: 0.07 },
    rail: { x0: 0.86, y0: 0.5, x1: 1, y1: 0.9 },
    text: { x0: 0, y0: 0.81, x1: 0.82, y1: 0.93 },
    nav: { x0: 0, y0: 0.94, x1: 1, y1: 1 },
  },
};

export const PLATFORM_CHOICES: { value: PlatformChoice; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "tiktok", label: "TikTok" },
  { value: "shorts", label: "Shorts" },
  { value: "reels", label: "Reels" },
];

const overlaps = (a: Zone, b: Zone) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** One of the app's parts: the top bar, the buttons, the description, the navigation bar. */
export type PlatformPart = "top" | "rail" | "text" | "nav";

/** Which of the app's parts a box of the frame sits under (the editor words them). */
export function coveredBy(platform: Platform, box: Zone): PlatformPart[] {
  const layout = PLATFORMS[platform];
  const parts: PlatformPart[] = ["top", "rail", "text", "nav"];
  return parts.filter((part) => {
    const zone = layout[part];
    return zone && overlaps(zone, box);
  });
}

type Placement = { alignment: number; margin_v: number; margin_h: number };

/** The band captions (or the hook) occupy, from the renderer's own placement: bottom-anchored
 * (ASS alignment 1–3), middle (4–6) or top (7–9), `lines` lines of `lineHeight` output pixels,
 * centred and at most `width` output pixels wide (text is centred and rarely fills the margins). */
export function textBand(
  place: Placement,
  size: { width: number; height: number },
  lines: number,
  lineHeight: number,
  width = size.width,
): Zone {
  const height = (lines * lineHeight) / size.height;
  const half = Math.min(width, size.width - 2 * place.margin_h) / size.width / 2;
  const x0 = 0.5 - half;
  const x1 = 0.5 + half;
  if (place.alignment <= 3) {
    const y1 = 1 - place.margin_v / size.height;
    return { x0, y0: y1 - height, x1, y1 };
  }
  if (place.alignment >= 7) {
    const y0 = place.margin_v / size.height;
    return { x0, y0, x1, y1: y0 + height };
  }
  return { x0, y0: 0.5 - height / 2, x1, y1: 0.5 + height / 2 };
}

/** "the buttons and the description", with the language's `and`. */
export function joinParts(parts: string[], and: (first: string, last: string) => string): string {
  if (parts.length <= 1) return parts[0] ?? "";
  return and(joinList(parts.slice(0, -1)), parts[parts.length - 1]);
}
