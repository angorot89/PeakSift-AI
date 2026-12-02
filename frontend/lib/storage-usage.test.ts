import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { storageView } from "./storage-usage-rules.ts";

const GB = 1024 ** 3;
const kinds = { videos: 3 * GB, clips: 0, shorts: GB / 2, audio: 0, visuals: 0 };

describe("storage", () => {
  it("lists only what takes space, biggest kinds in a fixed order", () => {
    const view = storageView({ used_bytes: 3.5 * GB, limit_bytes: 50 * GB, by_kind: kinds });
    assert.equal(view.summary, "3.5 GB of 50.0 GB used");
    assert.equal(view.percent, 7);
    assert.equal(view.level, "ok");
    assert.equal(view.note, null);
    assert.deepEqual(view.rows, [
      { label: "Source videos", size: "3.0 GB" },
      { label: "Shorts", size: "512.0 MB" },
    ]);
  });

  it("says how much is left when nearly full, and what still works when full", () => {
    const nearly = storageView({ used_bytes: 46 * GB, limit_bytes: 50 * GB, by_kind: kinds });
    assert.equal(nearly.level, "nearly");
    assert.match(nearly.note ?? "", /^4\.0 GB left\./);
    const full = storageView({ used_bytes: 51 * GB, limit_bytes: 50 * GB, by_kind: kinds });
    assert.equal(full.level, "full");
    assert.equal(full.percent, 100);
    assert.match(full.note ?? "", /Shorts you render still finish/);
  });

  it("shows only the amount used when there is no limit", () => {
    const view = storageView({ used_bytes: 0, limit_bytes: null, by_kind: {} });
    assert.deepEqual(view, { summary: "0 B used", percent: null, level: "ok", note: null, rows: [] });
  });
});
