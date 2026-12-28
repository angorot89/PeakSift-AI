import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canSearch, emptySearch, highlightedWords, matchSummary, momentClock, spokenMatches } from "./find-clips-rules.ts";

describe("find clips", () => {
  it("highlights only whole transcript words and preserves Arabic, accents and punctuation", () => {
    const text = "أحمد, Café! cat / catalog… cat 🐈";
    const parts = highlightedWords({ text, matched: ["أحمد", "cat"], related: ["Café"] });
    assert.equal(parts.map((part) => part.text).join(""), text);
    assert.deepEqual(parts.filter((part) => part.highlight).map((part) => part.text), ["أحمد", "Café", "cat", "cat"]);
  });

  it("summarizes the words in the recording once, in order, separate from related matches", () => {
    assert.deepEqual(spokenMatches([
      { matched: ["price"], related: [] },
      { matched: ["price", "pricing"], related: ["cost"] },
    ]), { matched: ["price", "pricing"], related: ["cost"] });
  });

  it("constrains the preview clock and scrubbing to a fractional span of a long source", () => {
    const clock = momentClock(3620.5, 3641.75);
    assert.equal(clock.seconds, 21.25);
    assert.equal(clock.toShort(0), 0);
    assert.equal(clock.toShort(3625.75), 5.25);
    assert.equal(clock.toShort(9999), clock.seconds);
    assert.equal(clock.toClip(-1), 3620.5);
    assert.equal(clock.toClip(12.25), 3632.75);
    assert.equal(clock.toClip(99), 3641.75);
  });

  it("says what a result is based on", () => {
    assert.deepEqual(matchSummary({ matched: ["pricing"], related: [] }), { kind: "heard", matched: ["pricing"], related: [] });
    assert.deepEqual(matchSummary({ matched: ["cat", "keyboard"], related: ["funny"] }), {
      kind: "heard",
      matched: ["cat", "keyboard"],
      related: ["funny"],
    });
    assert.deepEqual(matchSummary({ matched: [], related: ["funny", "laugh"] }), { kind: "related", related: ["funny", "laugh"] });
    assert.equal(matchSummary({ matched: [], related: [] }), null);
  });

  it("explains an empty search", () => {
    assert.deepEqual(emptySearch([], []), { kind: "noTerms" });
    assert.deepEqual(emptySearch(["pricing"], ["cost"]), { kind: "noMatch", words: ["pricing", "cost"] });
  });

  it("needs two real characters", () => {
    assert.equal(canSearch(" a "), false);
    assert.equal(canSearch("ai"), true);
  });
});
