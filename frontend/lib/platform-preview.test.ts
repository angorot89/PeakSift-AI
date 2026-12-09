import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { coveredBy, joinParts, PLATFORMS, textBand } from "./platform-preview.ts";

const SIZE = { width: 1080, height: 1920 };

describe("platform preview", () => {
  it("places text bands like the renderer (bottom, middle, top)", () => {
    const bottom = textBand({ alignment: 2, margin_v: 384, margin_h: 80 }, SIZE, 2, 96);
    assert.equal(bottom.y1, 0.8);
    assert.equal(Math.round(bottom.y0 * 1000) / 1000, 0.7);
    const middle = textBand({ alignment: 5, margin_v: 0, margin_h: 80 }, SIZE, 2, 96);
    assert.equal(middle.y0 + middle.y1, 1);
    const top = textBand({ alignment: 8, margin_v: 200, margin_h: 80 }, SIZE, 1, 96);
    assert.equal(Math.round(top.y0 * 1000) / 1000, 0.104);
    const narrow = textBand({ alignment: 5, margin_v: 0, margin_h: 80 }, SIZE, 2, 96, 756);
    assert.deepEqual([narrow.x0, narrow.x1].map((v) => Math.round(v * 100) / 100), [0.15, 0.85]);
    assert.deepEqual(coveredBy("tiktok", narrow), []); // centred captions clear the buttons
  });

  it("says which of the app's parts cover a band", () => {
    const low = { x0: 0.07, y0: 0.82, x1: 0.93, y1: 0.9 };
    assert.deepEqual(coveredBy("tiktok", low), ["rail", "text"]);
    const middle = { x0: 0.07, y0: 0.45, x1: 0.8, y1: 0.55 };
    assert.deepEqual(coveredBy("reels", middle), []);
    const top = { x0: 0.07, y0: 0.03, x1: 0.93, y1: 0.1 };
    assert.deepEqual(coveredBy("shorts", top), ["top"]);
    assert.equal(PLATFORMS.shorts.nav, null);
  });

  it("joins parts in plain words", () => {
    const and = (first: string, last: string) => `${first} and ${last}`;
    assert.equal(joinParts(["the buttons"], and), "the buttons");
    assert.equal(joinParts(["the top bar", "the buttons", "the description"], and), "the top bar, the buttons and the description");
  });
});
