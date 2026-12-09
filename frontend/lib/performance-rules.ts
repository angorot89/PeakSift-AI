// Pure helpers for performance analytics (no React, no fetch): types, honest formatting
// (null is "not reported", never 0) and the copy for access states and OAuth outcomes. Words come
// from the interface catalog (English by default); numbers and days follow the interface language.

import { currentFormatLocale } from "./format.ts";
import { analytics as englishAnalytics } from "./i18n/en/analytics.ts";

/** The words these rules use (the interface catalog's `analytics.rules`). */
export type RuleWords = typeof englishAnalytics.rules;
const EN = englishAnalytics.rules;

export type AnalyticsAccess = {
  enabled: boolean;
  connected: boolean;
  connection_status: string | null;
  analytics_access: boolean;
  simulated: boolean;
};

export type SyncInfo = {
  kind: string;
  status: "queued" | "syncing" | "completed" | "failed";
  error_code: string | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
};

export type PerformanceWindow = {
  key: "day_1" | "day_3" | "day_7";
  days_expected: number;
  days_reported: number;
  status: "complete" | "open" | "incomplete";
  engaged_views: number | null;
  views: number | null;
  average_view_percentage: number | null;
  watch_time_seconds: number | null;
  likes: number | null;
  comments: number | null;
  subscribers_gained: number | null;
};

export type Position = {
  metric: "engaged_views" | "average_view_percentage";
  window: string;
  value: number;
  median: number;
  ratio: number | null;
  label: "above" | "near" | "below";
};

export type Baseline = {
  metric: "engaged_views" | "average_view_percentage";
  window: string;
  sample_size: number;
  minimum_sample: number;
  median: number | null;
  reliable: boolean;
};

export type VideoPerformance = {
  id: string;
  project_id: string;
  edit_id: string | null;
  title: string;
  published_at: string;
  duration_seconds: number | null;
  privacy: string | null;
  remote_status: "active" | "remote_missing" | "unknown";
  source: "youtube" | "fake" | null;
  simulated: boolean;
  video_url: string | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  counters_observed_at: string | null;
  engaged_views: number | null;
  average_view_percentage: number | null;
  processed_through: string | null;
  processed_days: number;
  last_synced_at: string | null;
  next_sync_at: string | null;
  latest_sync: SyncInfo | null;
  recipe: string | null;
  windows: PerformanceWindow[];
  positions: Position[];
};

export type PerformanceOverview = { access: AnalyticsAccess; videos: VideoPerformance[]; baselines: Baseline[] };

export type DailyMetric = {
  date: string;
  metric_version: string;
  views: number | null;
  engaged_views: number | null;
  likes: number | null;
  comments: number | null;
  watch_time_seconds: number | null;
  average_view_duration_seconds: number | null;
  average_view_percentage: number | null;
  subscribers_gained: number | null;
};

export type VideoPerformanceDetail = VideoPerformance & {
  provenance: Record<string, unknown>;
  daily: DailyMetric[];
  snapshots: { observed_at: string; views: number | null; likes: number | null; comments: number | null }[];
  syncs: SyncInfo[];
};

/** Where the creator stands, in the order the page must handle it. */
export type AccessState = "disabled" | "not_connected" | "reconnect" | "upgrade" | "ready";

export function accessState(access: AnalyticsAccess): AccessState {
  if (!access.enabled) return "disabled";
  if (!access.connected) return "not_connected";
  if (access.connection_status !== "connected") return "reconnect";
  if (!access.analytics_access) return "upgrade";
  return "ready";
}

/** "—" for not reported (never "0"); compact from 10,000 up. */
export function metric(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const locale = currentFormatLocale();
  return Math.abs(value) >= 10_000
    ? new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(value)
    : new Intl.NumberFormat(locale).format(value);
}

const fixed = (value: number, digits: number) =>
  new Intl.NumberFormat(currentFormatLocale(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);

export function percent(value: number | null | undefined): string {
  return value === null || value === undefined
    ? "—"
    : new Intl.NumberFormat(currentFormatLocale(), { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 100);
}

export function seconds(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : `${fixed(value, 1)}\u00a0s`;
}

/** "2026-10-20" → "Oct 20" (a reporting day; no timezone shift). */
export function reportingDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(currentFormatLocale(), {
    month: "short", day: "numeric", timeZone: "UTC",
  });
}

export function viewDefinition(version: string, words: RuleWords = EN): string {
  if (version === "youtube_views_2026_08") return words.viewDefinitions.current;
  if (version === "youtube_views_2025_03") return words.viewDefinitions.shorts2025;
  return words.viewDefinitions.earlier;
}

export function syncLabel(sync: SyncInfo | null, words: RuleWords = EN): string | null {
  if (!sync) return null;
  if (sync.status === "queued" || sync.status === "syncing") return words.refreshing;
  if (sync.status === "failed") return sync.error_message ?? words.refreshFailed;
  return null;
}

/** What the analytics OAuth callback reported (``?analytics=…``), or null. */
export function analyticsOutcome(
  params: URLSearchParams,
  words: RuleWords = EN,
): { ok: boolean; title: string; message: string } | null {
  const outcome = params.get("analytics");
  if (outcome === "connected") {
    return { ok: true, title: words.outcome.connectedTitle, message: words.outcome.connectedText };
  }
  if (outcome !== "error") return null;
  const reason = params.get("reason") ?? "";
  return {
    ok: false,
    title: words.outcome.notConnectedTitle,
    message: (Object.hasOwn(words.outcome.reasons, reason) ? words.outcome.reasons[reason] : null) ?? words.outcome.fallback,
  };
}

/** Bars for one daily series: missing values stay gaps (never drawn as 0). */
export function seriesOf(days: DailyMetric[], key: "engaged_views" | "average_view_percentage") {
  return days.map((day) => ({ date: day.date, value: day[key] }));
}

/** A clean axis top (1, 2, 2.5 or 5 × 10^n) at or above the largest value. */
export function niceMax(values: (number | null)[]): number {
  const max = Math.max(0, ...values.filter((v): v is number => v !== null));
  if (max <= 0) return 1;
  const exponent = 10 ** Math.floor(Math.log10(max));
  for (const step of [1, 2, 2.5, 5, 10]) if (step * exponent >= max) return step * exponent;
  return 10 * exponent;
}

/** English window names (kept for callers without the interface catalog). */
export const WINDOW_LABELS: Record<PerformanceWindow["key"], string> = EN.windows;

/** A window in words: its figure when complete, otherwise why there is none (never 0). */
export function windowSummary(w: PerformanceWindow | undefined, words: RuleWords = EN): string {
  if (!w) return words.notSynced;
  if (w.status === "open") return words.stillProcessing(w.days_reported, w.days_expected);
  if (w.status === "incomplete") return words.notCompared;
  return words.engagedViews(metric(w.engaged_views));
}

/** "1.4× your usual" style wording; observational, never a verdict or a prediction. */
export function positionText(p: Position, words: RuleWords = EN): string {
  const where = words.positions[p.label];
  // Two decimals below 2× so a "near" 0.85× never reads as 0.8×.
  const ratio = p.ratio === null ? "" : words.ratio(fixed(p.ratio, p.ratio < 2 ? 2 : 1));
  return `${where}${ratio}`;
}

/** The creator's own usual short, or why there is no reliable pattern yet. */
export function baselineText(b: Baseline | undefined, words: RuleWords = EN): string {
  if (!b) return words.noPattern;
  if (!b.reliable) return words.notEnoughWeeks(b.sample_size, b.minimum_sample);
  return b.metric === "average_view_percentage"
    ? words.baselineViewed(percent(b.median), b.sample_size)
    : words.baselineEngaged(metric(b.median), b.sample_size);
}

export type Insight = {
  id: string;
  rank: number;
  feature: string;
  value: string;
  metric: "engaged_views" | "average_view_percentage";
  window: string;
  direction: "higher" | "lower";
  group_size: number;
  comparison_size: number;
  group_median: number;
  comparison_median: number;
  ratio: number | null;
  consistency: number;
  confidence: "limited" | "moderate";
  statement: string;
  dismissed: boolean;
  group: { id: string; title: string }[];
  comparison: { id: string; title: string }[];
};

export type Insights = {
  status: "ready" | "insufficient";
  source: string;
  simulated: boolean;
  engine_version: string;
  computed_at: string;
  sample_size: number;
  minimum_sample: number;
  minimum_group: number;
  insights: Insight[];
};

/** What to say when there are no visible patterns (never a fake insight). */
export function insightsEmptyText(data: Insights, words: RuleWords = EN): string {
  if (data.status === "insufficient") return words.insightsInsufficient(data.sample_size, data.minimum_sample);
  return words.insightsNone(data.sample_size);
}

export function confidenceText(insight: Insight, words: RuleWords = EN): string {
  return insight.confidence === "moderate"
    ? words.moderate(insight.group_size, insight.comparison_size)
    : words.limited(insight.group_size, insight.comparison_size);
}

export type Total = { value: number | null; reported: number; of: number };

/** A sum over the Shorts that reported the figure; null (shown "—") when none did — never 0. */
function total(videos: VideoPerformance[], pick: (video: VideoPerformance) => number | null): Total {
  const values = videos.map(pick).filter((v): v is number => v !== null && v !== undefined);
  return { value: values.length ? values.reduce((sum, v) => sum + v, 0) : null, reported: values.length, of: videos.length };
}

/** The summary cards: only figures YouTube reported, with how many Shorts they cover. */
export function summaryTotals(videos: VideoPerformance[]) {
  return {
    views: total(videos, (v) => v.views),
    engaged: total(videos, (v) => v.engaged_views),
    likes: total(videos, (v) => v.likes),
  };
}

/** "from 3 of 5 Shorts" when a total does not cover every Short; null when it does (or none). */
export function coverage(t: Total, words: RuleWords = EN): string | null {
  return t.reported > 0 && t.reported < t.of ? words.coverage(t.reported, t.of) : null;
}

/** "Analytics updated through Oct 20": the newest day YouTube has processed for any Short. */
export function freshness(videos: VideoPerformance[], words: RuleWords = EN): string | null {
  const days = videos.map((v) => v.processed_through).filter((d): d is string => !!d).sort();
  return days.length ? words.freshness(reportingDay(days[days.length - 1])) : null;
}
