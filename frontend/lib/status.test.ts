// Run with: npm test (node's built-in test runner; no extra dependencies).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { humanStatus } from "./status.ts";

describe("human status language", () => {
  it("speaks in four plain states", () => {
    assert.deepEqual(humanStatus("queued"), { kind: "waiting", tone: "waiting" });
    assert.deepEqual(humanStatus("completed"), { kind: "ready", tone: "success" });
    assert.deepEqual(humanStatus("ready"), { kind: "ready", tone: "success" });
    assert.deepEqual(humanStatus("failed"), { kind: "needsAttention", tone: "danger" });
  });
  it("names a recognisable step while working", () => {
    assert.equal(humanStatus("transcribing").kind, "transcribing");
    assert.equal(humanStatus("analyzing").kind, "findingMoments");
  });
  it("never shows an internal name", () => {
    assert.deepEqual(humanStatus("some_new_internal_state"), { kind: "processing", tone: "processing" });
    assert.deepEqual(humanStatus("rendering", true), { kind: "needsAttention", tone: "warning" });
  });
});
