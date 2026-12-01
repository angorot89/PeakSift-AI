import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { handleFromConfiguration, handleKey, handleProblem, handleRequest, handleSeconds, NO_HANDLE } from "./handle.ts";

describe("handle tag", () => {
  it("cleans and checks handles like the server", () => {
    assert.equal(handleProblem("@peak.sift_AI"), null);
    assert.equal(handleProblem("مرحبا"), null);
    assert.match(handleProblem("@") ?? "", /Type/);
    assert.match(handleProblem("two words") ?? "", /letters/);
    assert.match(handleProblem("a".repeat(31)) ?? "", /30/);
  });

  it("requests only a usable tag and reads it back", () => {
    assert.equal(handleRequest(NO_HANDLE), null);
    const state = { on: true, text: " @peaksift", corner: "bottom_right" as const, timing: "whole" as const };
    assert.deepEqual(handleRequest(state), { text: "peaksift", corner: "bottom_right", timing: "whole" });
    assert.equal(handleRequest({ ...state, text: "bad tag" }), null);
    const back = handleFromConfiguration({ handle: { version: "handle_v1", text: "peaksift", corner: "bottom_right", timing: "whole" } });
    assert.equal(handleKey(back), handleKey(state));
    assert.deepEqual(handleFromConfiguration({}), NO_HANDLE);
  });

  it("shows for the opening or the whole Short", () => {
    assert.equal(handleSeconds("opening", 20), 3);
    assert.equal(handleSeconds("opening", 2), 2);
    assert.equal(handleSeconds("whole", 20), 20);
  });
});
