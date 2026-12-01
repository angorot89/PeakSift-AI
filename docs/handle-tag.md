# Handle tag

Built 1 December 2026 (the [completion plan](completion-plan.md), item 5), from the StreamLadder
clip-editor study ("social stickers": the creator's handle as a tag).

## What it is

Brand → **Handle tag**: the creator's @handle as a small label — bold white text on a dark,
semi-transparent box — in a corner of the safe area, for the first 3 seconds or the whole Short.

## The edit's `handle` section

```json
"handle": {"version": "handle_v1", "text": "peaksift", "corner": "top_right", "timing": "whole"}
```

- `text` is the creator's handle without the `@` (it is drawn with one): letters, digits, `.`, `_`
  and `-`, at most 30 (`clean_handle`); anything else is refused, never repaired.
- `corner` is one of four corners of the General Social Safe Area; `timing` is `opening` (3 s,
  never past the end) or `whole`.
- Drawn by libass from the same subtitle file as the captions and the hook (`handle_ass`), escaped
  by `escape_ass_text_v2`; a Short without captions still gets its text layer for the tag.
- No platform logo or icon is drawn: names of apps are trademarks.
- The section appears only when used, so earlier edits keep their fingerprints.

## Checked

`tests/test_clip_edit_handle.py` (cleaning, refusals, fingerprints, the label's style, corner and
time, a render without captions still drawing the tag, a real libass render, the API);
`lib/handle.test.ts`; a real browser on a local test stack: `@peaksift`, top right, whole Short →
preview → a real render with the tag in its corner.
