# Censor: bleep words out

Built 29 November 2026 at the creator's request, from the StreamLadder clip-editor study
([product-research/streamladder-live-benchmark.md](product-research/streamladder-live-benchmark.md)).
A Short can bleep or silence words the creator picks; its captions show them masked (`f***`).

## The edit's `censor` section

```json
"censor": {"version": "censor_v1", "sound": "bleep", "track_id": "…", "words": [30, 34]}
```

- `words` are positions (`i`) of words in one **completed word timing track of this clip** — the
  same track word-synced captions and Tighten's pauses use. Times are never sent by the editor and
  never estimated: the server reads them from that track, so a clip without word timing cannot be
  censored.
- `services/clip_edit/censor.py` (`CensorConfig`) validates: non-negative integer positions, at
  most 200, sorted and de-duplicated; `sound` is `bleep` or `silence`. The API and the render
  check that the track is this clip's, completed, and still has every named word with a real
  interval inside the clip (`dynamic_text.censored_words`); otherwise 409 / a failed render
  `censor_words_unavailable`. Nothing is repaired.
- The section appears in the snapshot only when a word is censored, so every earlier edit keeps
  its fingerprint.

## The render

After Tighten, `censor_clip` writes `censored.mkv` into the attempt workspace: the picture is
copied untouched (the composition encodes it once), the clip's audio is silenced over each word —
padded 0.06 s either side, because recognizers place word edges approximately — and, for a bleep,
a 1 kHz tone at −12 dBFS is laid over exactly those ranges (5 ms switching, `amix` without
normalization). The ranges are moved onto the Short's timeline with the cuts; a word Tighten
removed needs nothing. Music, sound effects, ducking and loudness are applied afterwards as
before. Only module-formatted numbers reach the filtergraph.

Captions show each censored word masked: the first letter stays, the other letters become `*`,
punctuation stays. Each censored word masks one matching word — the nearest in time within 1.5 s
— in word-synced cues and in phrase captions alike (`mask_texts`). The opening hook is the
creator's own text and is not changed.

## The editor

Tighten → **Censor words**: Bleep or Silence, a word search, "Censor “…” every time", and the
clip's words as buttons (pressed = censored, shown masked; words Tighten cut are struck through).
The preview masks the captions (`lib/censor.ts` mirrors the server's rules) and, while playing,
mutes the clip and plays a tone over the censored words (`use-censor-preview.ts`); the render is
authoritative. Versions say "Censored".

## Checked

- `tests/test_clip_edit_censor.py`: the section (normalization, fingerprints, refusals), words only
  from the track, masking (punctuation, Arabic, nearest word, phrase timing), padded and merged
  ranges after cuts, real FFmpeg (silence below −80 dBFS inside, a 1 kHz bleep, the 440 Hz source
  untouched around it), the pipeline with and without Tighten, a missing word failing safely, a
  real render, and the API (other clip's track, unknown words, malformed sections).
- `lib/censor.test.ts`: the same rules in the editor.
- Real browser on a local test stack: "moment" every time and "stream." in a tightened Short →
  preview captions `S*****.` → a real render with a 1 kHz bleep at both words on the Short's
  timeline and `M*****` burned in.

## Limitations

- Needs word timing: words are only as precise as the recognizer (hence the padding).
- Only the creator's picks: there is no automatic profanity list.
- A word in the opening hook or in B-roll audio (always muted anyway) is not touched.
