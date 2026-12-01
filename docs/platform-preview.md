# Platform preview

Built 1 December 2026 (the [completion plan](completion-plan.md), item 2), from the StreamLadder
clip-editor study: its preview draws the platform's own buttons over the video, so the creator
sees what they cover.

## What it does

Beside the editor's preview, **See it in** offers Off, TikTok, Shorts and Reels. The chosen app's
top bar, right-hand buttons, account name and description, and (TikTok, Reels) navigation bar are
drawn over the preview (`components/app/editor/platform-overlay.tsx`). A note then says, in words,
whether the captions or the opening hook may sit under any of them, with **Move captions to the
middle** when that would help and the hook is not already there.

## Rules

- Editor only: nothing is rendered into the Short, and the choice is not part of the edit.
- Neutral icons only: no platform logos (trademarks), no invented counts, names or sounds
  ("@you", grey lines for the description, "Original sound").
- The zones (`lib/platform-preview.ts`) are approximate — they change with the phone and the app's
  version — and the editor says so. Coverage uses the renderer's own caption and hook placement
  (`/caption-styles`) with a centred line about 70 % of the frame wide (the hook: its style's
  maximum line width).
- The overlay is decorative (`aria-hidden`); the coverage note is a live status.

## Checked

`lib/platform-preview.test.ts` (bands placed like the renderer, coverage, wording); a real browser
on a local test stack: TikTok over a Short with bottom captions → "may sit under the buttons and
the description" → *Move captions to the middle* → clear.
