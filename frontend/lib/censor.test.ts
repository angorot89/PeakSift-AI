import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  censorFromConfiguration,
  censorKey,
  censorRanges,
  censorRequest,
  censoredWords,
  maskCues,
  maskSpans,
  maskWord,
  NO_CENSOR,
  sameWords,
  toggleWord,
} from "./censor.ts";

const WORDS = [
  { i: 0, start: 0.0, end: 0.4, text: "Hello" },
  { i: 1, start: 0.4, end: 0.8, text: "there" },
  { i: 2, start: 0.8, end: 1.4, text: "friends," },
  { i: 3, start: 1.5, end: 2.0, text: "Friends" },
];

describe("censor", () => {
  it("masks like the server: first letter kept, punctuation kept", () => {
    assert.equal(maskWord("fuck"), "f***");
    assert.equal(maskWord("Shit!"), "S***!");
    assert.equal(maskWord("a"), "*");
    assert.equal(maskWord("don't"), "d**'*");
    assert.equal(maskWord("كلب"), "ك**");
  });

  it("masks the nearest matching word, and phrase captions too", () => {
    const spans = [
      { start: 0, end: 1.5, text: "Hello there friends," },
      { start: 1.5, end: 3, text: "my friends are here" },
    ];
    const masked = maskSpans(spans, [{ start: 0.8, end: 1.4, text: "friends" }]);
    assert.deepEqual(masked.map((s) => s.text), ["Hello there f******,", "my friends are here"]);
    assert.equal(maskSpans(spans, [{ start: 9, end: 9.3, text: "friends" }])[0].text, spans[0].text);
  });

  it("masks the preview's word cues", () => {
    const word = (text: string, start: number, end: number) => ({ text, start, end, attached: false });
    const cues = [{ start: 0, end: 1.4, timed: true, lines: [[word("Hello", 0, 0.4), word("friends,", 0.8, 1.4)]] }];
    const masked = maskCues(cues, [{ start: 0.8, end: 1.4, text: "friends," }]);
    assert.deepEqual(masked[0].lines[0].map((w) => w.text), ["Hello", "f******,"]);
    assert.equal(cues[0].lines[0][1].text, "friends,"); // the input is untouched
  });

  it("pads and merges the audio ranges", () => {
    assert.deepEqual(censorRanges([{ start: 1, end: 1.3 }, { start: 1.35, end: 1.5 }, { start: 0, end: 0.2 }], 3), [
      [0, 0.26],
      [0.94, 1.56],
    ]);
  });

  it("toggles words of one track and finds every occurrence", () => {
    let state = toggleWord(NO_CENSOR, 2, "t1");
    state = toggleWord(state, 0, "t1");
    assert.deepEqual(state.words, [0, 2]);
    assert.deepEqual(toggleWord(state, 2, "t1").words, [0]);
    assert.deepEqual(toggleWord(state, 1, "t2"), { sound: "bleep", trackId: "t2", words: [1] });
    assert.deepEqual(sameWords(WORDS, "friends"), [2, 3]);
    assert.deepEqual(censoredWords(state, WORDS, "t1").map((w) => w.i), [0, 2]);
    assert.deepEqual(censoredWords(state, WORDS, "t2"), []); // another track's positions
  });

  it("requests only what is censored and reads stored versions back", () => {
    assert.equal(censorRequest(NO_CENSOR), null);
    const state = { sound: "silence" as const, trackId: "t1", words: [3, 1, 3] };
    assert.deepEqual(censorRequest(state), { sound: "silence", track_id: "t1", words: [1, 3] });
    const stored = { censor: { version: "censor_v1", sound: "silence", track_id: "t1", words: [1, 3] } };
    assert.deepEqual(censorFromConfiguration(stored), { sound: "silence", trackId: "t1", words: [1, 3] });
    assert.deepEqual(censorFromConfiguration({}), NO_CENSOR);
    assert.equal(censorKey(censorFromConfiguration(stored)), censorKey(state));
  });
});
