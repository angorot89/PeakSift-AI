# Making PeakSift easier to use: visual and UX brainstorm

Written 2 December 2026 after a tour of Home, Shorts, a project's Overview and the editor at
1440 px and at phone width (375 px), on a local test stack with real data. Ideas are ranked by
how much friction they remove for a creator, and every one stays inside the project's rules in
`CLAUDE.md`: no generated media, no predictions, no new platforms or markets.

## What the tour found

| Where | Friction |
| --- | --- |
| Editor tools | With eight tools in one row, the names are cut off at desktop width ("Tight…", "Capti…", "Openi…"). |
| Editor versions | Eleven versions share one title ("Split facecam") and nearly the same line. There's no way to tell them apart or see what each changed. |
| Editor output line | With Tighten and a teaser it read "−0.2 s tightened": the teaser made the Short longer, so the number went negative. |
| Editor notice | "Loaded the settings of Split facecam · Pop captions · Bottom · Music · …" is a run-on sentence across four lines. |
| Home | Recent Shorts all read "The whole test", the same as the clip, with no version to tell them apart. |
| Everywhere | A long editor scrolls a lot on a phone. Rendering is the slowest step, and the editor gives the only news about it. |

## Built now (this pull request)

1. **Tool names in full.** More than six tools wrap into rows of four, so every name shows.
2. **Numbered versions with what changed.** Each version reads "Version 11 · Split facecam" with
   its full settings, the date and time it was made, and a line such as "New: Large captions, Big
   words · Removed: Teaser" compared with the version before it. The diff is deterministic,
   computed from the version summaries (`lib/version-diff.ts`).
3. **A plain output line.** "0.4 s cut · 3 s teaser first · Large captions · …" replaces the
   negative "tightened" figure.
4. **A short notice.** "Loaded the settings of version 11" instead of the run-on summary.

## Next, ranked

1. **Undo and redo in the editor**: built. ⌘Z / ⇧⌘Z (Ctrl+Z / Ctrl+Y) and buttons next to
   Reset. The history holds whole snapshots of the settings (the draft plus Tighten's marks,
   `lib/edit-history.ts`), and quick changes such as typing or dragging merge into one step. Text
   fields keep the browser's own undo of the typing. Reset can be undone too.
2. **Keyboard shortcuts and a "?" sheet**: built. Space or K to play, J / L or ← / → to step
   1 s (⇧ for 5 s), 1–8 for the tools, ⌘↵ to render, ? for the sheet
   (`lib/editor-shortcuts.ts`). Keys never fight the focused control: text fields keep their
   typing, and buttons, sliders, tabs and timeline items keep Space and the arrows.
3. **Hover to play**: built. Short tiles (Home, the library), the Overview's top moments and Find
   Clips results play muted while a mouse rests on them (moments loop within their own range).
   Never on touch screens or with reduced motion.
4. **Version tags on Home and in the library**: built. Home's Recent Shorts and the Overview's
   Shorts carry the library's "v11" tag (read as "version 11 of 11") when a clip has more than
   one version, numbered by the server exactly as the library numbers them. The Overview's Shorts
   play on hover too, and Split facecam and Facecam corner are named instead of "Vertical".
5. **Before and after**: built. **Original** on the stage (or the `\` key) draws the clip as
   filmed over the preview — the whole frame, without framing, captions, visuals or effects — at
   the same moment. It follows the preview's own video, so comparing never moves the playhead or
   the sound (`components/app/editor/original-layer.tsx`).
6. **A render bar that follows you**: built. On every page, a small card shows Shorts rendering
   now with their real stage and the pipeline's own progress, and "Play it" once a render the
   bar saw finishes (`GET /workspace/renders`, `lib/render-bar.ts`). It asks every 3 s while
   something renders and every 20 s otherwise, never while the tab is hidden; the editor tells it
   when a render starts, and it leaves out the clip open in the editor.
7. **A first-run checklist on Home**: already there. `gettingStarted` (upload → moments → first
   Short) shows on Home until a Short is ready.
8. **Phone editor**: a sticky mini preview while scrolling the settings, so changes stay visible.
9. **A light theme.** The tokens already exist, but this is a large visual change and needs the
   creator's go-ahead before it is designed.

## Not proposed, by the project's rules

Generated thumbnails, virality or performance scores, AI-written captions or titles, stock media,
and anything that publishes without the creator's click.
