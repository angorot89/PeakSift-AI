# Facecam layouts

Built 1 December 2026 (the [completion plan](completion-plan.md), item 3), from the StreamLadder
clip-editor study ("Split", "Small facecam"). For streams, gameplay and screen recordings with a
camera in a corner.

## The layouts

- **Split facecam** (`split`): the facecam box fills the top 40 % of the Short (1080 × 768), the
  main box (the game or screen) the bottom 60 % (1080 × 1152).
- **Facecam corner** (`facecam`): the main box fills the Short (9:16); the facecam box is a
  486 × 364 (4:3) inset with a 6 px white border, centred near the top (115 px down).

## The edit's `regions` section

```json
"layout": "split",
"regions": {"version": "facecam_v1",
            "face": {"x": 0.07, "y": 0.03, "w": 0.3, "h": 0.3793},
            "main": {"x": 0.2363, "y": 0, "w": 0.5273, "h": 1}}
```

- Boxes are fractions of the display-oriented source frame (x right, y down), rounded to 0.01 %.
- `services/clip_edit/facecam.py` (`FacecamRegions`) validates them: inside the frame, at least
  5 % of it. Each box must have its slot's shape **on this source**. The API checks this against
  the clip's recorded size (422), and the render checks it again against the probed size
  (`invalid_regions`), within 3 %. Boxes are never stretched or repaired.
- The section exists only for these layouts, so every earlier edit keeps its fingerprint. A
  migration adds the two names to `ck_clip_edits_layout`.

## The render

`facecam_graph` splits the input. Each box is cropped (`crop=w=iw*…`), scaled to cover its slot
and cropped exactly to it; then the two are stacked (`vstack`) or overlaid with a padded border.
The graph ends in `[framed]`, so effects, visuals, the brand, captions and the hook follow as for
every other layout. Only module-formatted numbers reach the filtergraph.

## The editor

Style → Layout offers **Split facecam** and **Facecam corner**. Choosing one opens **Facecam and
game**: a frame of the clip with the two boxes.
- Drag a box, or focus it and use the arrow keys (Shift moves further). Each box also has a size
  slider. Boxes keep their slot's shape, so nothing is stretched (`lib/facecam.ts`).
- *Reset boxes* puts them back where they started: the facecam top left, the game centred and large.
- Switching between the two layouts refits the boxes.
- The preview (`FacecamPreview`) shows each box filling its slot from two synchronized copies of
  the clip. The main copy is the clock and carries the sound.

## Checked

- `tests/test_clip_edit_facecam.py` covers:
  - snapshots only for these layouts;
  - refusals: missing boxes, boxes outside the frame or too small, wrong types, the wrong shape;
  - exact graphs;
  - real FFmpeg on a red / blue source: camera on top or inset with its border, game below or behind;
  - the pipeline, real renders, a wrong-shape render failing safely, and the API.
- `lib/facecam.test.ts`: shapes, default boxes the server accepts on wide, tall and square
  sources, moves and resizes inside the frame, refitting, stored versions.
- Real browser on a local test stack: Split facecam → boxes → keyboard move → render; the
  rendered Short matches the preview.

## Limitations

- Two boxes and two fixed arrangements; no per-scene layouts, circle masks or face detection for
  the boxes.
