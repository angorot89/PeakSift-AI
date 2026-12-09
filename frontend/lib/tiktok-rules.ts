// TikTok publishing (pure rules, no React): the words for TikTok's visibility levels, checking
// a post before it is sent, and the options the server stores. Unit-tested with node --test.
// The server checks everything again against what TikTok offers the creator at that moment.
// Words come from the `publishing` catalog of the interface language.

import type { PublishingWords } from "./publishing-rules.ts";

export type TikTokPrivacy = "PUBLIC_TO_EVERYONE" | "MUTUAL_FOLLOW_FRIENDS" | "FOLLOWER_OF_CREATOR" | "SELF_ONLY";

/** What TikTok offers this creator for a post right now. */
export type TikTokCreator = {
  nickname: string;
  username: string;
  privacy_levels: string[];
  comment_disabled: boolean;
  duet_disabled: boolean;
  stitch_disabled: boolean;
  max_duration_seconds: number | null;
};

export type TikTokForm = {
  caption: string;
  /** Empty until the creator chooses: TikTok requires a choice, never a default. */
  privacy: TikTokPrivacy | "";
  allowComment: boolean;
  allowDuet: boolean;
  allowStitch: boolean;
  commercial: boolean;
  yourBrand: boolean;
  brandedContent: boolean;
  musicConfirmed: boolean;
};

export const TIKTOK_CAPTION_MAX = 2200; // UTF-16 units, which is what a JS string's length counts

export const EMPTY_TIKTOK_FORM: TikTokForm = {
  caption: "",
  privacy: "",
  allowComment: false,
  allowDuet: false,
  allowStitch: false,
  commercial: false,
  yourBrand: false,
  brandedContent: false,
  musicConfirmed: false,
};

const PRIVACY_LEVELS: TikTokPrivacy[] = ["PUBLIC_TO_EVERYONE", "FOLLOWER_OF_CREATOR", "MUTUAL_FOLLOW_FRIENDS", "SELF_ONLY"];
const isLevel = (level: string): level is TikTokPrivacy => (PRIVACY_LEVELS as string[]).includes(level);

export const tiktokPrivacyLabel = (level: string, words: PublishingWords): string =>
  isLevel(level) ? words.tiktok.privacy[level] : level;

/** The levels TikTok offers, in TikTok's order, minus what branded content rules out. */
export function privacyChoices(creator: TikTokCreator, form: Pick<TikTokForm, "commercial" | "brandedContent">, words: PublishingWords) {
  return creator.privacy_levels
    .filter(isLevel)
    .map((level) => ({
      value: level,
      label: words.tiktok.privacy[level],
      // TikTok: branded content cannot be visible only to the creator.
      disabled: level === "SELF_ONLY" && form.commercial && form.brandedContent,
    }));
}

export type TikTokProblems = Partial<Record<"caption" | "privacy" | "commercial" | "music" | "duration", string>>;

/** What stops this post from being sent, by field. Empty when it can go. */
export function tiktokProblems(
  form: TikTokForm,
  creator: TikTokCreator,
  durationSeconds: number | null,
  words: PublishingWords,
): TikTokProblems {
  const w = words.tiktok.problems;
  const problems: TikTokProblems = {};
  if (form.caption.length > TIKTOK_CAPTION_MAX) problems.caption = w.caption(form.caption.length, TIKTOK_CAPTION_MAX);
  if (!form.privacy) problems.privacy = w.chooseWho;
  else if (!creator.privacy_levels.includes(form.privacy)) problems.privacy = w.notAvailable;
  else if (form.privacy === "SELF_ONLY" && form.commercial && form.brandedContent) problems.privacy = w.brandedPrivate;
  if (form.commercial && !form.yourBrand && !form.brandedContent) problems.commercial = w.commercial;
  if (!form.musicConfirmed) problems.music = w.music;
  const limit = creator.max_duration_seconds;
  if (limit && durationSeconds && durationSeconds > limit) problems.duration = w.duration(limit);
  return problems;
}

/** The options sent with the post. Switches TikTok has turned off for the creator stay off. */
export function tiktokOptions(form: TikTokForm, creator: TikTokCreator): Record<string, boolean | string> {
  return {
    privacy_level: form.privacy,
    allow_comment: form.allowComment && !creator.comment_disabled,
    allow_duet: form.allowDuet && !creator.duet_disabled,
    allow_stitch: form.allowStitch && !creator.stitch_disabled,
    commercial: form.commercial,
    brand_organic: form.commercial && form.yourBrand,
    brand_content: form.commercial && form.brandedContent,
    music_usage_confirmed: form.musicConfirmed,
  };
}

/** What TikTok will label the post with, as its guidelines ask the creator to be told. */
export function commercialNotice(
  form: Pick<TikTokForm, "commercial" | "yourBrand" | "brandedContent">,
  words: PublishingWords,
): string | null {
  if (!form.commercial || (!form.yourBrand && !form.brandedContent)) return null;
  return form.brandedContent ? words.tiktok.paidPartnership : words.tiktok.promotional;
}

/** TikTok's consent screen and nothing else. */
export function isTikTokConsentUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname === "www.tiktok.com" && parsed.pathname.startsWith("/v2/auth/authorize");
  } catch {
    return false;
  }
}

/** What coming back from TikTok's consent screen means (null when the address says nothing). */
export function tiktokOutcome(params: URLSearchParams, words: PublishingWords): { ok: boolean; message: string } | null {
  const w = words.tiktok.outcome;
  const outcome = params.get("tiktok");
  if (outcome === "connected") return { ok: true, message: w.connected };
  if (outcome !== "error") return null;
  const reasons: Record<string, string> = {
    denied: w.denied,
    invalid_state: words.outcome.invalidState,
    expired: words.outcome.expired,
    signin_required: words.outcome.signinRequired,
    missing_refresh_token: w.missingRefreshToken,
    insufficient_scope: w.insufficientScope,
    exchange_failed: w.exchangeFailed,
    disabled: w.disabled,
  };
  return { ok: false, message: reasons[params.get("reason") ?? ""] ?? words.outcome.incomplete };
}

/** Where a TikTok post stands, in words. Never "posted" before TikTok says so. */
export function tiktokStage(
  job: { status: string; progress_percent: number; is_stale: boolean; simulated: boolean },
  words: PublishingWords,
): { label: string; tone: "working" | "done" | "attention" } {
  const w = words.tiktok.stage;
  if (job.is_stale) return { label: words.stalled, tone: "attention" };
  switch (job.status) {
    case "queued":
    case "preparing":
      return { label: words.gettingReady, tone: "working" };
    case "uploading":
      return { label: w.uploading(job.progress_percent), tone: "working" };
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
