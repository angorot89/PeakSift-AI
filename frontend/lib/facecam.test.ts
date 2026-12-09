import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  defaultRegions,
  heightFor,
  maxWidth,
  moveBox,
  placeBox,
  refit,
  regionsFromConfiguration,
  regionsKey,
  regionsProblem,
  resizeBox,
} from "./facecam.ts";

const close = (a: number, b: number, eps = 0.002) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

describe("facecam boxes", () => {
  it("keeps each slot's shape on the source", () => {
    // 1080:768 on 1920 × 1080 → h = w × 1920 × 768 / (1080 × 1080)
    close(heightFor("split", "face", 0.4, 1920, 1080), 0.5057);
    close(heightFor("facecam", "main", 0.3164, 1920, 1080), 1, 0.003);
    close(maxWidth("facecam", "main", 1920, 1080), 0.3164);
    assert.equal(maxWidth("split", "face", 1080, 1920), 1);
  });

  it("starts with valid boxes the server accepts", () => {
    for (const layout of ["split", "facecam"] as const) {
      for (const [w, h] of [[1920, 1080], [1080, 1920], [64, 64]]) {
        const regions = defaultRegions(layout, w, h);
        assert.equal(regionsProblem(layout, regions, w, h), null, `${layout} ${w}x${h}`);
      }
    }
  });

  it("moves and resizes inside the frame without changing the shape", () => {
    const box = placeBox("split", "face", 0.5, 0.5, 0.4, 1920, 1080);
    const moved = moveBox(box, 2, 2);
    close(moved.x + moved.w, 1);
    close(moved.y + moved.h, 1);
    const bigger = resizeBox("split", "face", box, 0.6, 1920, 1080);
    close(bigger.h / bigger.w, box.h / box.w);
    const tiny = resizeBox("split", "face", box, 0.001, 1920, 1080);
    assert.equal(tiny.w, 0.05);
  });

  it("refits boxes for another layout and spots problems", () => {
    const split = defaultRegions("split", 1920, 1080);
    const inset = refit("facecam", split, 1920, 1080);
    assert.equal(regionsProblem("facecam", inset, 1920, 1080), null);
    assert.equal(regionsProblem("facecam", split, 1920, 1080)?.kind, "shape");
    assert.deepEqual(regionsProblem("split", { ...split, face: { ...split.face, x: 0.9 } }, 1920, 1080), { box: "face", kind: "outside" });
  });

  it("reads stored versions and compares them", () => {
    const regions = defaultRegions("split", 1920, 1080);
    const stored = { regions: { version: "facecam_v1", ...regions } };
    assert.equal(regionsKey(regionsFromConfiguration(stored)), regionsKey(regions));
    assert.equal(regionsFromConfiguration({}), null);
    assert.equal(regionsKey(null), "");
  });
});
