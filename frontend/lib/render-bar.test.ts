import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { announcement, barItems, barTitle, editorClip, renderHref, renderLine, type RenderItem } from "./render-bar.ts";

const item = (id: string, over: Partial<RenderItem> = {}): RenderItem => ({
  edit_id: id,
  clip_id: `clip-${id}`,
  project_id: "p1",
  clip_title: `Moment ${id}`,
  project_name: "Stream",
  status: "rendering",
  progress_percent: 0,
  stalled: false,
  completed_at: null,
  ...over,
});

describe("render bar", () => {
  it("words each real stage, with progress only when the pipeline reported it", () => {
    assert.deepEqual(renderLine(item("a", { status: "queued" })), { text: "Waiting to start", tone: "working" });
    assert.equal(renderLine(item("a")).text, "Rendering");
    assert.equal(renderLine(item("a", { progress_percent: 42 })).text, "Rendering · 42%");
    assert.equal(renderLine(item("a", { status: "validating" })).text, "Checking the video");
    assert.deepEqual(renderLine(item("a", { stalled: true })), { text: "Stopped responding", tone: "problem" });
    assert.deepEqual(renderLine(item("a", { status: "ready" })), { text: "Ready", tone: "done" });
    assert.deepEqual(renderLine(item("a", { status: "failed" })), { text: "Didn't finish", tone: "problem" });
  });

  it("leads to the finished Short, or to the editor on that version", () => {
    assert.equal(renderHref(item("a", { status: "ready" })), "/shorts/a");
    assert.equal(renderHref(item("a")), "/projects/p1/clips/clip-a?edit=a");
  });

  it("knows the clip open in the editor", () => {
    assert.equal(editorClip("/projects/p1/clips/c9"), "c9");
    assert.equal(editorClip("/projects/p1/clips/c9/auto-edit"), null);
    assert.equal(editorClip("/shorts"), null);
  });

  it("shows what renders now, and finished renders only once seen rendering and not dismissed", () => {
    const renders = {
      active: [item("a"), item("b")],
      finished: [item("c", { status: "ready" }), item("d", { status: "ready" }), item("e", { status: "failed" })],
    };
    const shown = barItems(renders, new Set(["c", "e"]), new Set(["e"]), "clip-b").map((i) => i.edit_id);
    assert.deepEqual(shown, ["a", "c"]); // b is open in the editor, d was never seen, e dismissed
    assert.deepEqual(barItems(null, new Set(), new Set(), null), []);
  });

  it("titles the bar by what matters most", () => {
    assert.equal(barTitle([item("a"), item("b", { status: "ready" })]), "Rendering 1 Short");
    assert.equal(barTitle([item("a"), item("b")]), "Rendering 2 Shorts");
    assert.equal(barTitle([item("a", { status: "ready" })]), "1 Short ready");
    assert.equal(barTitle([item("a", { status: "ready" }), item("b", { status: "ready" })]), "2 Shorts ready");
    assert.equal(barTitle([item("a", { status: "failed" })]), "A Short needs attention");
    assert.equal(barTitle([item("a", { stalled: true }), item("b", { status: "failed" })]), "2 Shorts need attention");
  });

  it("announces a render it saw finish", () => {
    const renders = { active: [], finished: [item("a", { status: "ready" })] };
    assert.equal(announcement(new Set(["a"]), renders), "Short ready: Moment a");
    assert.equal(announcement(new Set(["z"]), renders), null);
    const failed = { active: [], finished: [item("b", { status: "failed" })] };
    assert.equal(announcement(new Set(["b"]), failed), "A Short didn't finish: Moment b");
  });
});
