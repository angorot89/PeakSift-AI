# Caption corrections

Built 1 December 2026 (the [completion plan](completion-plan.md), item 4), from the StreamLadder
clip-editor study (every caption editable as text). Recognizers mishear names, slang and brand
words; the creator fixes them where they appear.

## The edit's `corrections` section

```json
"corrections": {"version": "corrections_v1", "track_id": "…",
                "words": [{"i": 4, "text": "stream"}]}
```

- `words` are positions (`i`) in one **completed word timing track of this clip** — the same track
  Censor, Tighten's pauses and word-synced captions use — with the creator's own text for each
  (whitespace collapsed, 1–40 characters, no control characters; at most 300).
- Only the captions change: the transcript and the word timing are never modified, and times
  always come from the track, re-checked at the API (409) and at render
  (`corrected_words_unavailable`). The text is the creator's, never a model's, and reaches the
  subtitle file through the same escaping as every caption.
- The section appears in the snapshot only when a word is fixed, so earlier edits keep their
  fingerprints.

## In the captions

Each corrected word replaces one matching word — the nearest in time within 1.5 s, as Censor
masks — in word-synced cues and phrase captions alike (`correct_texts`). The word's trailing
punctuation stays (`channel.` fixed to `stream` reads `stream.`). A word that is both fixed and
censored is masked in its fixed spelling. The opening hook is the creator's own text and is not
touched.

## The editor

Captions → **Fix words**: a word search, the clip's words as buttons (fixed words show their new
text), and for the picked word "“…” should read" with *Fix word*, *Use the original* and *Cancel*.
The preview applies the same rule (`lib/corrections.ts`); versions say "Words fixed".

## Checked

`tests/test_clip_edit_corrections.py` (the section, refusals, words only from the track, nearest
match with punctuation, the render's captions, fixed + censored, a missing word failing safely,
the API); `lib/corrections.test.ts`; a real browser on a local test stack: "channel." fixed to
"stream" → preview "TO THE STREAM." → a real render with "TO THE STREAM." burned in.
