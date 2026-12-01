# Hook clip (teaser)

Built 1 December 2026 (the [completion plan](completion-plan.md), item 6), from the StreamLadder
clip-editor study ("add a hook clip: a moment plays first"). The best moment opens the Short as a
teaser, then the Short plays from the start.

## The edit's `teaser` section

```json
"teaser": {"version": "teaser_v1", "start": 15.0, "end": 18.0}
```

- A 1–5 s range of the clip (clip-local seconds, rounded to 10 ms), inside the clip — checked at
  the API (422) and at render (`invalid_teaser`). Nothing is repaired.
- The teaser plays the range as it is (Tighten does not shorten it), then the clip as tightened.
- The section appears only when used, so every earlier edit keeps its fingerprint **and its
  exact render path** (the teaser code runs only for edits that have one).

## The Short's timeline

The teaser is the **start of the Short's timeline**: the Short lasts the teaser plus the clip.
Everything the creator places — the hook, visuals, effects, sound effects, music, the handle
tag, the end card — keeps its Short time, so an opening hook sits over the teaser. Data that
comes from the source is copied into every place it is heard (`ShortTimeline` in
`services/clip_edit/teaser.py`): word-synced and phrase captions, the framing path (each piece
starts with the framing the source had there) and censored ranges (a censored word is bleeped
in the teaser too). The render plays the pieces in order through the same trim-and-join step as
Tighten.

## The editor

Opening → **Play a moment first**: find the moment in the preview, *Use the preview's moment*,
choose 2–5 s, *Play from the start*, *Remove teaser*. The preview plays the teaser first, then the
clip; since a clip moment can play twice, it tracks which part is playing and every seek (the
timeline, the controls, panels) goes through `timeMap.seek`. The timeline shows a join after the
teaser, the teaser's frames and its captions first (`teaserCues`). Versions say "Teaser".

## Checked

- `tests/test_clip_edit_teaser.py`: rounding, refusals, the Short's length with and without cuts,
  copies of spans, words (in time order), the framing path and censored ranges; the render's
  captions (the teaser's words first, heard twice → captioned twice), a teaser past the clip
  failing safely, a real render longer by the teaser, the API.
- `lib/teaser.test.ts`: fitting, checks, teaser cues first, stored versions.
- Real browser on a local test stack (a tightened Short): a 3 s teaser at 0:15 → the preview plays
  0:15–0:18 as 0:00–0:03, then the clip from 0:03 → a real 23.2 s render with the teaser's own
  words first and the clip after.

## Limitations

One teaser, from the same clip; no reordering beyond it.
