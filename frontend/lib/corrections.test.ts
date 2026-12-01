import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  correctCues,
  correctedWords,
  correctionsFromConfiguration,
  correctionsKey,
  correctionsRequest,
  correctSpans,
  NO_CORRECTIONS,
  setCorrection,
  textProblem,
} from "./corrections.ts";

const WORDS = [
  { i: 0, start: 0.0, end: 0.4, text: "Hello" },
  { i: 1, start: 0.4, end: 0.8, text: "there" },
  { i: 2, start: 0.8, end: 1.4, text: "friends," },
];

describe("caption corrections", () => {
  it("replaces the nearest matching word like the server, keeping punctuation", () => {
    const spans = [
      { start: 0, end: 1.5, text: "Hello there friends," },
      { start: 1.5, end: 3, text: "my friends are here" },
    ];
    const fixed = correctSpans(spans, [{ start: 0.8, end: 1.4, text: "friends,", replacement: "fronds" }]);
    assert.deepEqual(fixed.map((s) => s.text), ["Hello there fronds,", "my friends are here"]);
    const far = correctSpans(spans, [{ start: 9, end: 9.4, text: "friends", replacement: "x" }]);
    assert.equal(far[0].text, spans[0].text);
  });

  it("corrects the preview's word cues without touching the input", () => {
    const word = (text: string, start: number, end: number) => ({ text, start, end, attached: false });
    const cues = [{ start: 0, end: 1.4, timed: true, lines: [[word("Hello", 0, 0.4), word("friends,", 0.8, 1.4)]] }];
    const fixed = correctCues(cues, [{ start: 0.8, end: 1.4, text: "friends,", replacement: "PeakSift" }]);
    assert.deepEqual(fixed[0].lines[0].map((w) => w.text), ["Hello", "PeakSift,"]);
    assert.equal(cues[0].lines[0][1].text, "friends,");
  });

  it("sets, removes and requests corrections of one track", () => {
    let state = setCorrection(NO_CORRECTIONS, 2, "fronds", "t1");
    state = setCorrection(state, 0, "  Hi  there ", "t1");
    assert.deepEqual(correctionsRequest(state), { track_id: "t1", words: [{ i: 0, text: "Hi there" }, { i: 2, text: "fronds" }] });
    assert.deepEqual(setCorrection(state, 2, null, "t1").words, { 0: "  Hi  there " });
    assert.deepEqual(setCorrection(state, 1, "x", "t2").words, { 1: "x" }); // another track replaces
    assert.deepEqual(correctedWords(state, WORDS, "t1").map((w) => w.replacement), ["Hi there", "fronds"]);
    assert.deepEqual(correctedWords(state, WORDS, "t2"), []);
    assert.equal(correctionsRequest(NO_CORRECTIONS), null);
  });

  it("checks the text and reads stored versions back", () => {
    assert.equal(textProblem("fronds"), null);
    assert.match(textProblem("   ") ?? "", /Type/);
    assert.match(textProblem("x".repeat(41)) ?? "", /40/);
    const stored = { corrections: { version: "corrections_v1", track_id: "t1", words: [{ i: 2, text: "fronds" }] } };
    const back = correctionsFromConfiguration(stored);
    assert.equal(correctionsKey(back), correctionsKey(setCorrection(NO_CORRECTIONS, 2, "fronds", "t1")));
    assert.deepEqual(correctionsFromConfiguration({}), NO_CORRECTIONS);
  });
});
