import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canRedo,
  canUndo,
  HISTORY_LIMIT,
  historyShortcut,
  MERGE_WITHIN_MS,
  recordChange,
  redo,
  startHistory,
  undo,
} from "./edit-history.ts";

const step = (h: ReturnType<typeof startHistory<string>>, value: string, now: number) => recordChange(h, value, value, now);

describe("editor history", () => {
  it("undoes and redoes whole steps", () => {
    let h = startHistory("a", "a");
    assert.equal(canUndo(h), false);
    h = step(h, "b", 1000);
    h = step(h, "c", 3000);
    assert.equal(h.present.value, "c");
    h = undo(h);
    assert.equal(h.present.value, "b");
    h = undo(h);
    assert.equal(h.present.value, "a");
    assert.equal(canUndo(h), false);
    assert.equal(undo(h), h);
    h = redo(h);
    h = redo(h);
    assert.equal(h.present.value, "c");
    assert.equal(canRedo(h), false);
    assert.equal(redo(h), h);
  });

  it("merges quick changes (typing, dragging) into one step", () => {
    let h = startHistory("", "");
    h = step(h, "H", 1000);
    h = step(h, "He", 1000 + MERGE_WITHIN_MS - 1);
    h = step(h, "Hey", 1000 + 2 * MERGE_WITHIN_MS - 2);
    assert.deepEqual(h.past.map((p) => p.value), [""]);
    assert.equal(undo(h).present.value, "");
    h = step(h, "Hey!", 10_000); // a pause starts a new step
    assert.deepEqual(h.past.map((p) => p.value), ["", "Hey"]);
  });

  it("ignores no-op changes and drops redo after a new change", () => {
    let h = step(step(startHistory("a", "a"), "b", 1000), "c", 3000);
    assert.equal(step(h, "c", 9000), h);
    h = undo(h);
    assert.equal(canRedo(h), true);
    h = step(h, "d", 9000);
    assert.equal(canRedo(h), false);
    assert.deepEqual(h.past.map((p) => p.value), ["a", "b"]);
  });

  it("does not merge a change into a step just restored by undo", () => {
    let h = step(step(startHistory("a", "a"), "b", 1000), "c", 3000);
    h = undo(h); // present "b"
    h = step(h, "x", 3001);
    assert.deepEqual(h.past.map((p) => p.value), ["a", "b"]);
  });

  it("keeps at most the last steps", () => {
    let h = startHistory("0", "0");
    for (let i = 1; i <= HISTORY_LIMIT + 20; i += 1) h = step(h, String(i), i * 10_000);
    assert.equal(h.past.length, HISTORY_LIMIT);
    assert.equal(h.past[0].value, "20");
  });

  it("reads the keyboard shortcuts, leaving text fields to the browser", () => {
    const key = (k: string, mods: Partial<{ metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }> = {}) => ({
      key: k,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      ...mods,
    });
    assert.equal(historyShortcut(key("z", { metaKey: true }), false), "undo");
    assert.equal(historyShortcut(key("Z", { metaKey: true, shiftKey: true }), false), "redo");
    assert.equal(historyShortcut(key("z", { ctrlKey: true }), false), "undo");
    assert.equal(historyShortcut(key("y", { ctrlKey: true }), false), "redo");
    assert.equal(historyShortcut(key("y", { metaKey: true }), false), null);
    assert.equal(historyShortcut(key("z"), false), null);
    assert.equal(historyShortcut(key("z", { metaKey: true, altKey: true }), false), null);
    assert.equal(historyShortcut(key("z", { metaKey: true }), true), null);
  });
});
