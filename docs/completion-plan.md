# Completion plan

Written 1 December 2026 at the creator's instruction ("continue working on the platform, don't stop
till it's fully done and ready"). Everything listed under **Built so far** in
[product-research/streamladder-live-benchmark.md](product-research/streamladder-live-benchmark.md)
is on `main`: quick start, Find Clips, scheduling and posting times, TikTok / Reels publishing
behind the same contract, Tighten, creator caption styles, the starter library, animated overlays
and Censor. This plan closes the remaining editor gaps from the StreamLadder clip-editor study, then
makes the platform ready to release.

Each item is one pull request. It lands on `main` only after its own CI run is green
(fast-forward), and the next item is built on top of it.

## A. Editor features still missing

| # | Feature | What the creator gets | Rules it keeps |
| --- | --- | --- | --- |
| 1 | **Effects: zoom, flash, shake** | An *Effects* track: punch-in or smooth zoom on a point, a white flash, a camera shake; dragged and resized on the timeline, seen in the preview | An `effects` section only when used; times on the Short's timeline; only validated numbers reach FFmpeg (`zoompan`, `eq`); captions, hook and visuals stay on top |
| 2 | **Platform preview** | See the Short under TikTok, YouTube Shorts or Instagram Reels buttons in the editor, and whether captions or the hook sit under them | Editor only, never rendered; neutral icons, no platform logos (trademarks) |
| 3 | **Facecam layouts** | *Split* (facecam over gameplay) and *Facecam corner*: two boxes the creator places on the source frame | New layouts with their boxes in the snapshot only when chosen; boxes validated inside the frame; fixed aspect per layout |
| 4 | **Caption corrections** | Fix a misheard word; the fix shows in word-synced and phrase captions | The transcript itself is never changed; corrections are the creator's words, never a model's; timing still comes only from the word track |
| 5 | **Handle tag** | The creator's @handle as a small tag for the opening or the whole Short | Text through `escape_ass_text` only; neutral icon, no platform logos |
| 6 | **Hook clip** | A moment from later in the clip plays first as a teaser, then the Short | Ranges are validated clip times like Tighten's; no reordering beyond one teaser |

Status (1 December 2026): all six are built. Effects (#296), the platform preview (#297) and
facecam layouts (#298) are on `main`; caption corrections (#299), the handle tag (#300) and the
hook clip (#301) are in pull requests stacked in that order.

## B. Ready to release

7. **Docs**: `CLAUDE.md` current state (what is on `main`), `README.md`, `docs/milestones.md` and
   the benchmark's build order — done.
8. **Release gates**: full backend and frontend suites, the real-render acceptance scripts, and the
   browser audit (no overflow, no axe WCAG 2.1 AA violation, no console errors) of the editor and
   every new panel at 1440 / 1024 / 768 / 390.
   Done for the editor: axe WCAG 2.1 AA, overflow, touch targets and console errors at 1440,
   1024, 768 and 375 with every tool open and a platform preview on — clean after three fixes
   (the phone grid column, 44 px touch targets, accent contrast). Full suites: 3,739 backend and
   318 frontend tests pass.
9. **Housekeeping that needs the creator's OK**: close the superseded open pull requests whose work
   already reached `main`, and tag a release.

## Not built, by the project's rules

Text to speech and voices, generated images, video or music, meme and brand sounds, trend sounds or
"trending" claims, platform logos, speed ramps, motion graphics, and a full multitrack timeline.
