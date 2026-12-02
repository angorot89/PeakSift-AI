import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { exportView, type DataExport } from "./data-export-rules.ts";

const base: DataExport = {
  id: "e1",
  status: "queued",
  file_size: null,
  error_message: null,
  created_at: "2026-12-02T10:00:00Z",
  completed_at: null,
  expires_at: null,
};

describe("download your data", () => {
  it("offers a new archive when there is none or it expired", () => {
    assert.deepEqual(exportView(null), { kind: "none" });
    assert.deepEqual(exportView({ ...base, status: "expired" }), { kind: "none" });
  });

  it("words the real stages while it is made", () => {
    assert.deepEqual(exportView(base), { kind: "working", text: "Waiting to start" });
    assert.deepEqual(exportView({ ...base, status: "building" }), { kind: "working", text: "Putting your archive together" });
  });

  it("offers the download with its size and date, or says why it failed", () => {
    const ready = exportView({ ...base, status: "ready", file_size: 2048, expires_at: "2026-12-09T10:00:00Z" });
    assert.deepEqual(ready, { kind: "ready", id: "e1", size: 2048, until: "2026-12-09T10:00:00Z" });
    assert.deepEqual(exportView({ ...base, status: "failed", error_message: "Storage was unavailable." }), {
      kind: "failed",
      text: "Storage was unavailable.",
    });
    assert.equal(exportView({ ...base, status: "failed" }).kind, "failed");
  });
});
