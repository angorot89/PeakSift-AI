# Caption extras

Built 2 December 2026, from the StreamLadder clip-editor study (caption size, punctuation and
"supersize" key words). Three choices on top of a caption style, for dynamic (word-aware)
captions only. Nothing is picked or rewritten automatically.

## The edit's `caption_look` section

```json
"caption_look": {"version": "caption_look_v1", "size": "large", "hide_punctuation": true,
                 "track_id": "…", "big_words": [4, 17]}
```

- **`size`**: `small`, `medium` or `large`, which scales the style's own size by 0.85, 1 or 1.15.
  Lines are fitted at that size by the same cue builder, so the preview and the render break
  lines identically.
- **`hide_punctuation`**: punctuation at the edges of words (`. , ! ? ; : …` and their Arabic
  forms, quotes, brackets) is left out of the captions. Apostrophes and hyphens stay. Cues are
  still grouped at sentence and clause ends, so they read the same. A word made only of
  punctuation is dropped. This runs last, after caption corrections and Censor's masking.
- **`big_words`**: positions of words in the captions' own word timing track (`track_id` must
  be the captions' track). Each is drawn 1.3 × larger (`\fs` around the word, so the entrance and
  the spoken-word pop still work). Lines are fitted with the big words' real width. Big words
  need word-synced captions: they are refused for phrase timing (422 at the API, 409 from the
  preview), and every position is re-checked against the track at the API (409) and at render
  (`big_words_unavailable`). The creator picks them; there is no automatic keyword choice.

The section exists only with a dynamic caption style and only when something differs from the
defaults, so every earlier edit keeps its fingerprint. Classic (phrase) caption styles and
Shorts without captions never carry it. The transcript and the word timing are never changed.

## The preview

`GET …/caption-preview` takes `size`, `hide_punctuation` and `big` (repeated word positions) and
returns each word's `big` flag, so the editor shows the renderer's own lines. The caption layer
draws the scaled size and big words at 1.3 em. When a fixed word brings its own punctuation, the
editor hides it again, as the render does.

## The editor

Captions → **Size and words**: *Caption size* (Small / Medium / Large), *Hide punctuation* (a
switch), and *Big words*: a word search and the clip's words as toggle buttons (up to 60). With
phrase-timed captions the panel says big words need word-synced captions. Versions read "Large
captions · Big words · No punctuation".

## Checked

`tests/test_clip_edit_caption_look.py` (the section, defaults and fingerprints, dynamic captions
only, the track rule, refusals, punctuation, the layout and the subtitle file, the render, a
missing word failing safely, the API and the preview) and `lib/caption-look.test.ts`. In a real
browser on a local test stack: Large re-laid the captions (17 lines became 18), hiding
punctuation removed "EDITOR."'s full stop, and the big word "BRAND" showed larger. A real render
of the same settings followed (see the pull request).
