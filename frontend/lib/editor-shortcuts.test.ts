import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { editorShortcut, shortcutList, type KeyPress } from "./editor-shortcuts.ts";

const press = (key: string, mods: Partial<KeyPress> = {}): KeyPress => ({
  key,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  ...mods,
});

describe("editor shortcuts", () => {
  it("plays, seeks and opens tools from the page", () => {
    assert.deepEqual(editorShortcut(press(" "), "page"), { type: "play" });
    assert.deepEqual(editorShortcut(press("k"), "page"), { type: "play" });
    assert.deepEqual(editorShortcut(press("j"), "page"), { type: "seek", by: -1 });
    assert.deepEqual(editorShortcut(press("l"), "page"), { type: "seek", by: 1 });
    assert.deepEqual(editorShortcut(press("ArrowLeft"), "page"), { type: "seek", by: -1 });
    assert.deepEqual(editorShortcut(press("ArrowRight", { shiftKey: true }), "page"), { type: "seek", by: 5 });
    assert.deepEqual(editorShortcut(press("3"), "page"), { type: "tool", index: 2 });
    assert.equal(editorShortcut(press("9"), "page"), null); // eight tools
    assert.deepEqual(editorShortcut(press("?", { shiftKey: true }), "page"), { type: "help" });
    assert.deepEqual(editorShortcut(press("\\"), "control"), { type: "compare" });
    assert.equal(editorShortcut(press("\\"), "text"), null);
  });

  it("leaves Space and the arrows to a focused control, but not letters and digits", () => {
    assert.equal(editorShortcut(press(" "), "control"), null);
    assert.equal(editorShortcut(press("ArrowLeft"), "control"), null);
    assert.deepEqual(editorShortcut(press("k"), "control"), { type: "play" });
    assert.deepEqual(editorShortcut(press("2"), "control"), { type: "tool", index: 1 });
  });

  it("leaves typing alone in text fields; only render works there", () => {
    for (const key of [" ", "k", "j", "1", "?", "ArrowLeft"]) assert.equal(editorShortcut(press(key), "text"), null);
    assert.equal(editorShortcut(press("z", { metaKey: true }), "text"), null);
    assert.deepEqual(editorShortcut(press("Enter", { metaKey: true }), "text"), { type: "render" });
    assert.deepEqual(editorShortcut(press("Enter", { ctrlKey: true }), "page"), { type: "render" });
  });

  it("undoes and redoes, and ignores other modified keys", () => {
    assert.deepEqual(editorShortcut(press("z", { metaKey: true }), "page"), { type: "undo" });
    assert.deepEqual(editorShortcut(press("z", { ctrlKey: true, shiftKey: true }), "control"), { type: "redo" });
    assert.equal(editorShortcut(press("k", { metaKey: true }), "page"), null); // ⌘K is the command menu
    assert.equal(editorShortcut(press("1", { altKey: true }), "page"), null);
    assert.equal(editorShortcut(press("Enter"), "page"), null);
  });

  it("lists the shortcuts with the platform's modifier", () => {
    const mac = shortcutList("⌘").flatMap((g) => g.items.flatMap((i) => i.keys));
    assert.ok(mac.includes("⌘ Z") && mac.includes("⇧⌘ Z") && mac.includes("⌘ ↵"));
    const pc = shortcutList("Ctrl").flatMap((g) => g.items.flatMap((i) => i.keys));
    assert.ok(pc.includes("Ctrl Z") && pc.includes("Ctrl Y") && pc.includes("Shift ←"));
  });
});
