import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { storageView } from "./storage-usage-rules.ts";

const GB = 1024 ** 3;
const kinds = { videos: 3 * GB, clips: 0, shorts: GB / 2, audio: 0, visuals: 0 };

describe("storage", () => {
  it("lists only what takes space, biggest kinds in a fixed order", () => {
    const view = storageView({ used_bytes: 3.5 * GB, limit_bytes: 50 * GB, by_kind: kinds });
    assert.equal(view.used, "3.5 GB");
    assert.equal(view.limit, "50.0 GB");
    assert.equal(view.percent, 7);
    assert.equal(view.level, "ok");
    assert.equal(view.left, null);
    assert.deepEqual(view.rows, [
      { kind: "videos", size: "3.0 GB" },
      { kind: "shorts", size: "512.0 MB" },
    ]);
  });

  it("says how much is left when nearly full, and what still works when full", () => {
    const nearly = storageView({ used_bytes: 46 * GB, limit_bytes: 50 * GB, by_kind: kinds });
    assert.equal(nearly.level, "nearly");
    assert.equal(nearly.left, "4.0 GB");
    const full = storageView({ used_bytes: 51 * GB, limit_bytes: 50 * GB, by_kind: kinds });
    assert.equal(full.level, "full");
    assert.equal(full.percent, 100);
    assert.equal(full.left, null);
  });

  it("shows only the amount used when there is no limit", () => {
    const view = storageView({ used_bytes: 0, limit_bytes: null, by_kind: {} });
    assert.deepEqual(view, { used: "0 B", limit: null, percent: null, level: "ok", left: null, rows: [] });
  });
});
