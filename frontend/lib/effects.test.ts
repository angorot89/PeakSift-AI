import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  effectProblem,
  effectsFromConfiguration,
  effectsInvalid,
  effectsKey,
  effectsRequest,
  FLASH_SECONDS,
  newEffect,
  pictureAt,
  pictureTransform,
  type EffectItem,
} from "./effects.ts";

const item = (over: Partial<EffectItem>): EffectItem => ({
  key: over.key ?? Math.random().toString(36),
  kind: "zoom",
  start: 0.5,
  end: 1.5,
  level: 1.8,
  x: 0.25,
  y: 0.25,
  style: "punch",
  strength: "light",
  ...over,
});

describe("effects", () => {
  it("adds effects at the playhead, inside the Short", () => {
    const zoom = newEffect("zoom", 9.5, 10);
    assert.deepEqual([zoom.start, zoom.end], [8.5, 10]);
    const flash = newEffect("flash", 3, 10);
    assert.equal(flash.end, 3 + FLASH_SECONDS);
    assert.deepEqual([newEffect("shake", 0, 0.4).start, newEffect("shake", 0, 0.4).end], [0, 0.4]);
  });

  it("finds the problems the server refuses", () => {
    const a = item({ key: "a" });
    assert.equal(effectProblem(a, [a], 10), null);
    const b = item({ key: "b", start: 1, end: 2 });
    assert.equal(effectProblem(b, [a, b], 10), "Zooms can't overlap.");
    assert.match(effectProblem(item({ end: 0.6 }), [], 10) ?? "", /at least/);
    assert.match(effectProblem(item({ kind: "shake", start: 0, end: 6 }), [], 10) ?? "", /shake lasts/);
    assert.match(effectProblem(item({ start: 9, end: 11 }), [], 10) ?? "", /past the end/);
    assert.equal(effectProblem(item({ kind: "flash", start: 9.9, end: 10.25 }), [], 10), null); // cut at the end
    assert.equal(effectsInvalid([a, b], 10), true);
  });

  it("requests only what the server needs, sorted, and reads versions back", () => {
    assert.equal(effectsRequest([]), null);
    const effects = [item({ kind: "flash", start: 2, end: 2.35 }), item({ key: "z" }), item({ kind: "shake", start: 3, end: 3.6, strength: "strong" })];
    const request = effectsRequest(effects)!;
    assert.deepEqual(request.items, [
      { kind: "zoom", start: 0.5, end: 1.5, level: 1.8, x: 0.25, y: 0.25, style: "punch" },
      { kind: "flash", at: 2 },
      { kind: "shake", start: 3, end: 3.6, strength: "strong" },
    ]);
    const back = effectsFromConfiguration({ effects: { version: "effects_v1", ...request } });
    assert.equal(effectsKey(back), effectsKey(effects));
    assert.deepEqual(effectsFromConfiguration({}), []);
  });

  it("moves the picture like the render", () => {
    const zoom = item({});
    assert.deepEqual(pictureAt([zoom], 0.2), { zoom: 1, left: 0, top: 0, flash: 0 });
    const zoomed = pictureAt([zoom], 1);
    assert.equal(zoomed.zoom, 1.8);
    // Towards the top left: the visible part starts at the frame's edge (clamped).
    assert.equal(zoomed.left, 0);
    assert.equal(pictureTransform(zoomed), "scale(1.8000) translate(0.000%, 0.000%)");
    const smooth = pictureAt([item({ style: "smooth", x: 0.5, y: 0.5 })], 0.6);
    assert.ok(smooth.zoom > 1 && smooth.zoom < 1.8); // easing in
    const flash = pictureAt([item({ kind: "flash", start: 2, end: 2.35 })], 2.05);
    assert.ok(Math.abs(flash.flash - 0.85) < 1e-9);
    assert.equal(pictureAt([item({ kind: "flash", start: 2, end: 2.35 })], 2.5).flash, 0);
    const shaken = pictureAt([item({ kind: "shake", start: 0, end: 1, strength: "strong" })], 0.03);
    assert.equal(shaken.zoom, 1.1);
    assert.ok(shaken.left > 0 && shaken.left < 0.1);
    assert.equal(pictureTransform({ zoom: 1, left: 0, top: 0 }), "");
  });
});
