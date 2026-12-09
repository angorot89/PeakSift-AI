import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  bigWordsOf,
  DEFAULT_LOOK,
  hidePunctuation,
  lookFromConfiguration,
  lookKey,
  lookRequest,
  lookParts,
  MAX_BIG_WORDS,
  stripPunctuation,
  toggleBigWord,
} from "./caption-look.ts";

const T = "track-a";

describe("caption extras", () => {
  it("strips punctuation at the edges of words, like the server", () => {
    assert.equal(stripPunctuation("huge!"), "huge");
    assert.equal(stripPunctuation("«wow»,"), "wow");
    assert.equal(stripPunctuation("don't"), "don't");
    assert.equal(stripPunctuation("U.S."), "U.S");
    assert.equal(stripPunctuation("لماذا؟"), "لماذا");
    assert.equal(stripPunctuation("…"), "");
  });

  it("hides punctuation in preview cues and drops punctuation-only words and lines", () => {
    const word = (text: string) => ({ text, start: 0, end: 1, attached: false });
    const cues = [
      { start: 0, end: 1, timed: true, lines: [[word("Wait,"), word("…")], [word("—!")]] },
      { start: 1, end: 2, timed: true, lines: [[word("…")]] },
    ];
    const out = hidePunctuation(cues);
    assert.equal(out.length, 1);
    assert.deepEqual(out[0].lines.map((l) => l.map((w) => w.text)), [["Wait"], ["—"]]);
  });

  it("toggles big words of one track and starts over for another track", () => {
    let state = toggleBigWord(DEFAULT_LOOK, 4, T);
    state = toggleBigWord(state, 1, T);
    assert.deepEqual(state.bigWords, [1, 4]);
    state = toggleBigWord(state, 4, T);
    assert.deepEqual(bigWordsOf(state, T), [1]);
    assert.deepEqual(bigWordsOf(state, "track-b"), []);
    assert.deepEqual(toggleBigWord(state, 2, "track-b").bigWords, [2]);
    let full = DEFAULT_LOOK;
    for (let i = 0; i < MAX_BIG_WORDS + 3; i += 1) full = toggleBigWord(full, i, T);
    assert.equal(full.bigWords.length, MAX_BIG_WORDS);
  });

  it("sends a section only when something differs, and big words only with their track", () => {
    assert.equal(lookRequest(DEFAULT_LOOK, T), null);
    assert.deepEqual(lookRequest({ ...DEFAULT_LOOK, size: "large" }, T), { size: "large", hide_punctuation: false });
    const big = toggleBigWord(DEFAULT_LOOK, 3, T);
    assert.deepEqual(lookRequest(big, T), { size: "medium", hide_punctuation: false, track_id: T, big_words: [3] });
    assert.equal(lookRequest(big, null), null); // phrase-timed captions: no big words
    assert.equal(lookRequest(big, "track-b"), null);
  });

  it("reads a stored version back and summarizes it", () => {
    const configuration = { caption_look: { version: "caption_look_v1", size: "small", hide_punctuation: true, track_id: T, big_words: [2, 5] } };
    const state = lookFromConfiguration(configuration);
    assert.deepEqual(state, { size: "small", hidePunctuation: true, trackId: T, bigWords: [2, 5] });
    assert.deepEqual(lookParts(state), ["smallCaptions", "bigWords", "noPunctuation"]);
    assert.deepEqual(lookFromConfiguration(null), DEFAULT_LOOK);
    assert.deepEqual(lookParts(DEFAULT_LOOK), []);
    assert.equal(lookKey(state), lookKey(lookFromConfiguration(JSON.parse(JSON.stringify(configuration)))));
  });
});
