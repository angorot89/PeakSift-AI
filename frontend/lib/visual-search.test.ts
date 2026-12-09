// Run with: npm test (node's built-in test runner; no extra dependencies).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  asSentence,
  isPreparing,
  matchedBy,
  sceneClock,
  sceneOffset,
  searchNote,
  canSearchByContent,
  searchStateKind,
  splitByStrength,
  searchText,
} from "./visual-search.ts";

describe("visual search rules", () => {
  it("sends clean, bounded text", () => {
    assert.equal(searchText("  rocket   launch \n"), "rocket launch");
    assert.equal(searchText("   "), "");
    assert.equal(searchText("x".repeat(250)).length, 100);
  });

  it("knows which states are still preparing", () => {
    for (const state of ["not_indexed", "queued", "indexing", "stale"] as const) assert.equal(isPreparing(state), true);
    for (const state of ["ready", "failed", "unavailable", undefined, null] as const) assert.equal(isPreparing(state), false);
  });

  it("explains when visual search did not take part", () => {
    assert.equal(searchNote(null), null);
    assert.equal(searchNote({ visual_search_used: true, assets_preparing: 0 }), null);
    assert.deepEqual(searchNote({ visual_search_used: true, assets_preparing: 1 }), { kind: "preparing", count: 1 });
    assert.deepEqual(searchNote({ visual_search_used: false, assets_preparing: 3 }), { kind: "preparing", count: 3 });
    assert.deepEqual(searchNote({ visual_search_used: false, assets_preparing: 0 }), { kind: "metadataOnly" });
  });

  it("starts a video element at its matched scene, never past the end (as the server does)", () => {
    assert.equal(sceneOffset(8.4, 2.5, 20), 7.15);
    assert.equal(sceneOffset(0.3, 2.5, 20), 0);
    assert.equal(sceneOffset(19.5, 2.5, 20), 17.5);
    assert.equal(sceneOffset(12, 2.5, 12.495), 9.99);
    assert.equal(sceneOffset(null, 2.5, 20), 0);
    assert.equal(sceneOffset(4, 3, 3), 0);
    assert.equal(sceneOffset(Number.NaN, 2.5, 20), 0);
    for (const scene of [0, 3.3, 9.9, 19.99]) assert.ok(sceneOffset(scene, 2.5, 20) + 2.5 <= 20);
  });

  it("says how a suggestion's asset matched", () => {
    assert.equal(matchedBy("visual"), "visual");
    assert.equal(matchedBy("visual_and_metadata"), "visual");
    assert.equal(matchedBy("metadata"), "metadata");
  });

  it("labels each asset's visual-search state plainly, with real progress", () => {
    const status = (state: string, done: number | null = null, total: number | null = null) =>
      ({ state, frames_done: done, frames_total: total }) as Parameters<typeof searchStateKind>[0];
    const preparing = { kind: "preparing", done: null, total: null };
    assert.deepEqual(searchStateKind(status("ready")), { kind: "ready" });
    assert.deepEqual(searchStateKind(status("failed")), { kind: "failed" });
    assert.deepEqual(searchStateKind(status("indexing", 2, 8)), { kind: "preparing", done: 2, total: 8 });
    assert.deepEqual(searchStateKind(status("indexing")), preparing);
    for (const state of ["queued", "not_indexed", "stale"]) assert.deepEqual(searchStateKind(status(state)), preparing);
    assert.equal(searchStateKind(status("unavailable")), null);
    assert.equal(searchStateKind(null), null);
  });

  it("ends server messages as sentences", () => {
    assert.equal(asSentence("No usable picture was found in this video"), "No usable picture was found in this video.");
    assert.equal(asSentence("Visual analysis could not start; try again "), "Visual analysis could not start; try again.");
    assert.equal(asSentence("Already a sentence."), "Already a sentence.");
  });

  it("gives a video's best scene as a clock time", () => {
    assert.equal(sceneClock(8.4), "0:08");
    assert.equal(sceneClock(65.9), "1:05");
    assert.equal(sceneClock(null), null);
    assert.equal(sceneClock(Number.NaN), null);
    assert.equal(sceneClock(-1), null);
  });

  it("splits results into best matches and more results, keeping order", () => {
    const hit = (id: string, strength?: "strong" | "possible") => ({
      id,
      match: strength ? { strength, method: "visual" as const, best_frame_time: null } : undefined,
    });
    const { best, more } = splitByStrength([hit("a", "possible"), hit("b", "strong"), hit("c"), hit("d", "strong")]);
    assert.deepEqual(best.map((h) => h.id), ["b", "d"]);
    assert.deepEqual(more.map((h) => h.id), ["a", "c"]);
  });

  it("offers search by what visuals show only when one is ready", () => {
    assert.equal(canSearchByContent([{ state: "indexing" }, null]), false);
    assert.equal(canSearchByContent([{ state: "failed" }, { state: "ready" }]), true);
  });
});
