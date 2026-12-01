# Effects: zoom, flash and shake

Built 1 December 2026 at the creator's request, from the StreamLadder clip-editor study
([product-research/streamladder-live-benchmark.md](product-research/streamladder-live-benchmark.md))
and the [completion plan](completion-plan.md). A Short can zoom towards a point, flash white or
shake, at times the creator places on the timeline.

## The edit's `effects` section

```json
"effects": {"version": "effects_v1", "items": [
  {"kind": "zoom", "start": 1.7, "end": 3.2, "level": 2.0, "x": 0.2, "y": 0.2, "style": "punch"},
  {"kind": "flash", "at": 5.4},
  {"kind": "shake", "start": 7.9, "end": 8.5, "strength": "light"}
]}
```

- Times are seconds on the **Short's timeline** (after Tighten), like the hook, visuals and sound
  effects.
- `services/clip_edit/effects.py` (`EffectsConfig`) validates and normalizes: at most 40 effects;
  a zoom lasts at least 0.3 s, at 1.1× to 2.5×, towards a point inside the frame (fractions),
  `smooth` (eased over 0.3 s) or `punch` (instant); a shake lasts 0.2 to 5 s, `light` or `strong`;
  a flash is a moment (a 0.05 s rise, then a 0.3 s fade). Zooms never overlap each other, nor do
  shakes; a zoom and a shake may. Values are rounded to 10 ms / 1 %, items sorted. Nothing is
  repaired.
- The API and the render check that every effect starts inside the Short and ends by its end (a
  flash near the end is simply cut there): 422 / a failed render `invalid_effects`.
- The section appears in the snapshot only when there are effects, so every earlier edit keeps its
  fingerprint.

## The render

The effects move the **framed picture** only: `with_effects` takes the layout's graph (ending in
`[framed]`), and inserts a constant frame rate, `zoompan` (zoom and shake, over the input time
`it`, `d=1`) and `eq` (the flash: brightness up, saturation down, `eval=frame`). Visuals, the
brand, captions and the hook are drawn afterwards, so they never zoom or shake. A shake is a
slight zoom (1.05× / 1.1×) with a bounded wobble at 9 and 11 Hz, so no edge ever shows. Only
module-formatted numbers reach the filtergraph; FFmpeg without `zoompan` or `eq` refuses effects
(503 / `effects_unavailable`).

## The editor

**Effects** tool: *Add zoom*, *Add flash*, *Add shake* at the playhead; each effect lists its
time, with zoom level, Smooth / Punch and a 3 × 3 "Zoom towards" grid, or the shake's strength.
The timeline has an **Effects** track: zooms and shakes move and resize, a flash moves, with the
same keyboard paths and snapping as visuals; invalid moves go back with the reason
(`effectProblem`). The preview transforms the picture layer (under visuals and text) with the
same formulas (`lib/effects.ts` `pictureAt`), driven by the video's clock once per animation
frame (`use-effects-preview.ts`). The render is authoritative.

## Checked

- `tests/test_clip_edit_effects.py`: normalization, defaults, refusals (overlaps, lengths, levels,
  points, unknown kinds, too many), fitting the Short, the filtergraph (numbers only, no `zoompan`
  without zoom or shake), real FFmpeg (a punch-in changes the picture, untouched before, a
  near-white flash, a shake and back), the pipeline (passed to the composer; a late effect fails
  safely), a real render and the API.
- `lib/effects.test.ts`: the same rules and the preview's picture math.
- Real browser on a local test stack: a tightened Short with a 2× punch-in towards the top left, a
  flash and a shake → preview transforms → a real render with the zoom, a white flash under the
  confetti and captions, and the shake.

## Limitations

- One zoom at a time; no keyframed pan, rotation or zoom blur.
- The preview moves the picture with CSS; the render's sampling is the final word.
