import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canSearch, emptySearch, matchSummary } from "./find-clips-rules.ts";

describe("find clips", () => {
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
