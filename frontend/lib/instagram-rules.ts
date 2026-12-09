// Instagram Reels (pure rules, no React): checking a caption before it is sent, the words for
// coming back from Meta's consent screen and for a post's state. Unit-tested with node --test.
// The server checks everything again. Words come from the `publishing` catalog of the interface language.

import type { PublishingWords } from "./publishing-rules.ts";

export const INSTAGRAM_CAPTION_MAX = 2200;
export const INSTAGRAM_MAX_HASHTAGS = 30;
export const INSTAGRAM_MAX_MENTIONS = 20;
export const INSTAGRAM_MIN_SECONDS = 3;
export const INSTAGRAM_MAX_SECONDS = 15 * 60;

const count = (text: string, mark: string) => text.split(/\s+/).filter((word) => word.startsWith(mark)).length;

export type InstagramProblems = Partial<Record<"caption" | "duration", string>>;

/** What stops this Reel from being sent, by field. Empty when it can go. */
export function instagramProblems(caption: string, durationSeconds: number | null, words: PublishingWords): InstagramProblems {
  const w = words.instagram.problems;
  const problems: InstagramProblems = {};
  const text = caption.trim();
  if (text.length > INSTAGRAM_CAPTION_MAX) problems.caption = w.caption(text.length, INSTAGRAM_CAPTION_MAX);
  else if (count(text, "#") > INSTAGRAM_MAX_HASHTAGS) problems.caption = w.hashtags(INSTAGRAM_MAX_HASHTAGS);
  else if (count(text, "@") > INSTAGRAM_MAX_MENTIONS) problems.caption = w.mentions(INSTAGRAM_MAX_MENTIONS);
  if (durationSeconds != null && (durationSeconds < INSTAGRAM_MIN_SECONDS || durationSeconds > INSTAGRAM_MAX_SECONDS)) {
    problems.duration = w.duration;
  }
  return problems;
}

/** "12 hashtags · 2 mentions" under the caption, when there are any. */
export function captionCounts(caption: string, words: PublishingWords): string {
  const parts: string[] = [];
  const tags = count(caption, "#");
  const mentions = count(caption, "@");
  if (tags) parts.push(words.instagram.hashtags(tags));
  if (mentions) parts.push(words.instagram.mentions(mentions));
  return parts.join(" · ");
}

/** Meta's consent screen and nothing else. */
export function isMetaConsentUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname === "www.facebook.com" && /^\/v\d+\.\d+\/dialog\/oauth$/.test(parsed.pathname);
  } catch {
    return false;
  }
}

/** What coming back from Meta's consent screen means (null when the address says nothing). */
export function instagramOutcome(params: URLSearchParams, words: PublishingWords): { ok: boolean; message: string } | null {
  const w = words.instagram.outcome;
  const outcome = params.get("instagram");
  if (outcome === "connected") return { ok: true, message: w.connected };
  if (outcome !== "error") return null;
  const reasons: Record<string, string> = {
    denied: w.denied,
    invalid_state: words.outcome.invalidState,
    expired: words.outcome.expired,
    signin_required: words.outcome.signinRequired,
    missing_refresh_token: w.missingRefreshToken,
    insufficient_scope: w.insufficientScope,
    no_instagram_account: w.noInstagramAccount,
    exchange_failed: w.exchangeFailed,
    disabled: w.disabled,
  };
  return { ok: false, message: reasons[params.get("reason") ?? ""] ?? words.outcome.incomplete };
}

/** Where a Reel stands, in words. Never "posted" before PeakSift has published it on Instagram. */
export function instagramStage(
  job: { status: string; progress_percent: number; is_stale: boolean; simulated: boolean },
  words: PublishingWords,
): { label: string; tone: "working" | "done" | "attention" } {
  const w = words.instagram.stage;
  if (job.is_stale) return { label: words.stalled, tone: "attention" };
  switch (job.status) {
    case "queued":
    case "preparing":
      return { label: words.gettingReady, tone: "working" };
    case "uploading":
      return { label: w.uploading, tone: "working" };
    case "uploaded":
    case "processing":
      return { label: w.processing, tone: "working" };
    case "published":
      return { label: job.simulated ? words.postedSimulated : w.posted, tone: "done" };
    case "provider_failed":
      return { label: w.failed, tone: "attention" };
    default:
      return { label: words.notPosted, tone: "attention" };
  }
}
