import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { summaryChanges, versionNumbers } from "./version-diff.ts";

describe("version changes", () => {
  it("lists what a version added and removed compared with the one before", () => {
    const before = "Split facecam · Pop captions · Bottom · Music · Teaser";
    const now = "Split facecam · Pop captions · Bottom · Music · Large captions · Big words";
    assert.deepEqual(summaryChanges(now, before), { added: ["Large captions", "Big words"], removed: ["Teaser"] });
    assert.deepEqual(summaryChanges(now, now), { added: [], removed: [] });
  });

  it("says nothing for the first version", () => {
    assert.deepEqual(summaryChanges("Fit · No captions", null), { added: [], removed: [] });
  });

  it("numbers a newest-first list from the total", () => {
    assert.deepEqual(versionNumbers(3, 11), [11, 10, 9]);
    assert.deepEqual(versionNumbers(4, 3), [4, 3, 2, 1]); // a render started since the count
  });
});
