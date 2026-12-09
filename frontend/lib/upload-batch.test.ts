import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { batchSummary } from "./upload-batch.ts";

describe("upload batches", () => {
  it("reports one progress for the whole batch, weighted by size", () => {
    const summary = batchSummary([
      { size: 300, state: "uploading", progress: 50 },
      { size: 100, state: "processing", progress: 100 },
    ]);
    assert.equal(summary.working, true);
    assert.equal(summary.percent, 63); // (150 + 100) / 400
    assert.deepEqual([summary.total, summary.finished, summary.failed], [2, 0, 0]);
  });

  it("leaves failed files out of the progress and says how many were added", () => {
    const summary = batchSummary([
      { size: 100, state: "done", progress: 100 },
      { size: 100, state: "existing", progress: 100 },
      { size: 999, state: "failed", progress: 10 },
    ]);
    assert.equal(summary.working, false);
    assert.equal(summary.percent, 100);
    assert.deepEqual([summary.added, summary.existing, summary.failed], [2, 1, 1]);
  });

  it("mentions files that were already in the project", () => {
    const existing = batchSummary([{ size: 5, state: "existing", progress: 100 }]);
    assert.deepEqual([existing.added, existing.existing, existing.failed, existing.working], [1, 1, 0, false]);
    const failed = batchSummary([{ size: 5, state: "failed", progress: 0 }]);
    assert.deepEqual([failed.added, failed.existing, failed.failed], [0, 0, 1]);
  });
});
