/** Facecam layouts: the facecam and main boxes on the source frame. Mirrors the server's rules
 * (`clip_edit/facecam.py`): each box keeps its slot's shape on this source, lies inside the
 * frame and is at least 5 % of it. Type imports only: unit-tested with node. */

export type FacecamLayout = "split" | "facecam";
export type BoxName = "face" | "main";
/** Fractions of the source frame (x right, y down). */
export type Box = { x: number; y: number; w: number; h: number };
export type Regions = Record<BoxName, Box>;

export const FACECAM_LAYOUTS: readonly FacecamLayout[] = ["split", "facecam"];
export const isFacecamLayout = (layout: string): layout is FacecamLayout => layout === "split" || layout === "facecam";

const W = 1080;
const H = 1920;
/** Each layout's slots in the Short (output pixels), and where they sit (fractions of it). */
export const SLOTS: Record<FacecamLayout, Record<BoxName, { w: number; h: number; left: number; top: number }>> = {
  split: {
    face: { w: W, h: 768, left: 0, top: 0 },
    main: { w: W, h: H - 768, left: 0, top: 768 / H },
  },
  facecam: {
    main: { w: W, h: H, left: 0, top: 0 },
    face: { w: 486, h: 364, left: (W - 486) / 2 / W, top: (115 + 6) / H },
  },
};
export const INSET_BORDER = 6;
const MIN_SIZE = 0.05;
const r4 = (v: number) => Math.round(v * 10000) / 10000;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A box's height (fraction) for a width (fraction), keeping its slot's shape on this source. */
export function heightFor(layout: FacecamLayout, name: BoxName, w: number, sourceW: number, sourceH: number): number {
  const slot = SLOTS[layout][name];
  return (w * sourceW * slot.h) / (slot.w * sourceH);
}

/** The largest width a box may have on this source (it must fit in both directions). */
export function maxWidth(layout: FacecamLayout, name: BoxName, sourceW: number, sourceH: number): number {
  const h1 = heightFor(layout, name, 1, sourceW, sourceH);
  return Math.min(1, 1 / h1);
}

/** A box of width `w` centred on (cx, cy), with its slot's shape, kept inside the frame. */
export function placeBox(layout: FacecamLayout, name: BoxName, cx: number, cy: number, w: number, sourceW: number, sourceH: number): Box {
  const width = clamp(w, MIN_SIZE, maxWidth(layout, name, sourceW, sourceH));
  const height = heightFor(layout, name, width, sourceW, sourceH);
  const x = clamp(cx - width / 2, 0, 1 - width);
  const y = clamp(cy - height / 2, 0, 1 - height);
  return { x: r4(x), y: r4(y), w: r4(width), h: r4(height) };
}

/** Where boxes start: the facecam in the top-left corner, the main picture centred and large. */
export function defaultRegions(layout: FacecamLayout, sourceW: number, sourceH: number): Regions {
  const faceW = Math.min(0.3, maxWidth(layout, "face", sourceW, sourceH));
  const faceH = heightFor(layout, "face", faceW, sourceW, sourceH);
  return {
    face: placeBox(layout, "face", 0.02 + faceW / 2, 0.03 + faceH / 2, faceW, sourceW, sourceH),
    main: placeBox(layout, "main", 0.5, 0.5, maxWidth(layout, "main", sourceW, sourceH), sourceW, sourceH),
  };
}

/** Moves a box by (dx, dy) fractions, inside the frame. */
export function moveBox(box: Box, dx: number, dy: number): Box {
  return { ...box, x: r4(clamp(box.x + dx, 0, 1 - box.w)), y: r4(clamp(box.y + dy, 0, 1 - box.h)) };
}

/** Resizes a box to width `w` around its centre, keeping its shape and the frame. */
export function resizeBox(layout: FacecamLayout, name: BoxName, box: Box, w: number, sourceW: number, sourceH: number): Box {
  return placeBox(layout, name, box.x + box.w / 2, box.y + box.h / 2, w, sourceW, sourceH);
}

/** The boxes again for another layout (or a source of another size): same centres and widths. */
export function refit(layout: FacecamLayout, regions: Regions, sourceW: number, sourceH: number): Regions {
  const fit = (name: BoxName) => {
    const b = regions[name];
    return placeBox(layout, name, b.x + b.w / 2, b.y + b.h / 2, b.w, sourceW, sourceH);
  };
  return { face: fit("face"), main: fit("main") };
}

/** Why the boxes cannot render on this source (as the server would say): which box, and what
 * is wrong with it (too small, outside the frame, or not the slot's shape); null when they can. */
export type RegionsProblem = { box: BoxName; kind: "tooSmall" | "outside" | "shape" };
export function regionsProblem(layout: FacecamLayout, regions: Regions, sourceW: number, sourceH: number): RegionsProblem | null {
  for (const box of ["face", "main"] as const) {
    const b = regions[box];
    if (b.w < MIN_SIZE || b.h < MIN_SIZE) return { box, kind: "tooSmall" };
    if (b.x < 0 || b.y < 0 || b.x + b.w > 1 + 1e-6 || b.y + b.h > 1 + 1e-6) return { box, kind: "outside" };
    const slot = SLOTS[layout][box];
    const shape = (b.w * sourceW) / (b.h * sourceH);
    if (Math.abs(shape / (slot.w / slot.h) - 1) > 0.03) return { box, kind: "shape" };
  }
  return null;
}

/** A stored version's boxes, or null. */
export function regionsFromConfiguration(configuration: Record<string, unknown> | null | undefined): Regions | null {
  const section = configuration?.regions as { face?: Box; main?: Box } | undefined;
  if (!section?.face || !section?.main) return null;
  const box = (b: Box): Box => ({ x: b.x, y: b.y, w: b.w, h: b.h });
  return { face: box(section.face), main: box(section.main) };
}

export const regionsKey = (regions: Regions | null | undefined) =>
  regions ? JSON.stringify(["face", "main"].map((n) => regions[n as BoxName]).map((b) => [r4(b.x), r4(b.y), r4(b.w), r4(b.h)])) : "";
