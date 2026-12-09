import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { formatBytes, formatDuration, setFormatLocale } from "./format.ts";

// Intl joins a number and its unit with a no-break space (which one depends on the ICU version).
const plain = (text: string) => text.replace(/[  ]/g, " ");

describe("formats follow the interface language", () => {
  afterEach(() => setFormatLocale("en"));

  it("English keeps its short units", () => {
    assert.equal(formatBytes(900), "900 B");
    assert.equal(formatBytes(42 * 1024), "42 KB");
    assert.equal(formatBytes(1.4 * 1024 ** 3), "1.4 GB");
    assert.equal(formatDuration(2 * 3600 + 14 * 60 + 3), "2h 14m 3s");
    assert.equal(formatDuration(45), "45s");
  });

  it("French uses its own units and decimal comma", () => {
    setFormatLocale("fr-MA");
    assert.equal(plain(formatBytes(900)), "900 o");
    assert.equal(plain(formatBytes(1.4 * 1024 ** 3)), "1,4 Go");
    assert.equal(plain(formatDuration(14 * 60 + 3)), "14 min 3 s");
  });
});
