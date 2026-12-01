import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { teaserAt, teaserCues, teaserFromConfiguration, teaserKey, teaserProblem, teaserRequest, teaserSeconds } from "./teaser.ts";

const word = (text: string, start: number, end: number) => ({ text, start, end, attached: false });

describe("hook clip (teaser)", () => {
  it("fits the teaser inside the clip and checks it like the server", () => {
    assert.deepEqual(teaserAt(9, 3, 10), { start: 7, end: 10 });
    assert.deepEqual(teaserAt(-1, 3, 10), { start: 0, end: 3 });
    assert.equal(teaserProblem(teaserAt(4, 3, 10), 10), null);
    assert.match(teaserProblem({ start: 0, end: 0.5 }, 10) ?? "", /1 to 5/);
    assert.match(teaserProblem({ start: 8, end: 11 }, 10) ?? "", /after the end/);
    assert.equal(teaserSeconds(null), 0);
  });

  it("puts the teaser's own words first and moves the rest after it", () => {
    const cues = [
      { start: 0, end: 1, timed: true, lines: [[word("Hello", 0, 1)]] },
      { start: 6, end: 7, timed: true, lines: [[word("wow", 6, 7)]] },
    ];
    const placed = teaserCues(cues, { start: 5.5, end: 7.5 }, (t) => t, () => true);
    assert.deepEqual(placed.map((c) => [c.lines[0][0].text, c.start, c.end]), [
      ["wow", 0.5, 1.5],
      ["Hello", 2, 3],
      ["wow", 8, 9],
    ]);
  });

  it("requests and reads stored versions", () => {
    assert.equal(teaserRequest(null), null);
    const back = teaserFromConfiguration({ teaser: { version: "teaser_v1", start: 2, end: 5 } });
    assert.equal(teaserKey(back), teaserKey({ start: 2, end: 5 }));
    assert.equal(teaserFromConfiguration({}), null);
  });
});
