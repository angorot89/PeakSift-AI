// The Shorts library's rules in one place (no React, no fetch; unit-tested with node --test):
// what each status is called, how it filters, sorts and searches, which actions are valid, and
// where they go. The server derives each Short's status (services/shorts_library.py); this file
// only puts it into the creator's words — the words themselves come from the `shorts` catalog.

import { currentFormatLocale } from "./format.ts";
import { shorts as ENGLISH } from "./i18n/en/shorts.ts";
import type { PublishJob, PublishPanel } from "./publishing-rules.ts";
import type { StatusTone } from "./status.ts";

/** The `shorts` catalog of the interface language (`useMessages().shorts`). */
export type ShortsWords = typeof ENGLISH;

export type ShortStatus =
  | "draft"
  | "rendering"
  | "ready"
  | "publishing"
  | "on_youtube"
  | "published"
  | "failed"
  | "needs_attention";

export type PublishState =
  | "not_published"
  | "preparing"
  | "uploading"
  | "processing"
  | "on_youtube"
  | "published"
  | "stalled"
  | "failed";

export type ShortReason = "render_failed" | "render_stalled" | "clip_failed" | "clip_stalled" | "publish_failed" | "publish_stalled";

export type ShortItem = {
  id: string;
  kind: "short" | "draft";
  status: ShortStatus;
  reason: ShortReason | null;
  title: string;
  edit_id: string | null;
  clip_id: string;
  project: { id: string; name: string };
  source: { id: string; filename: string };
  duration_seconds: number | null;
  /** What can be previewed: the rendered Short, the moment's cut, or nothing yet. */
  preview: "short" | "clip" | null;
  version: { number: number; count: number } | null;
  /** The template version and brand this Short was made with (recorded with it). */
  template: { id: string | null; name: string; version: number | null } | null;
  brand: { name: string } | null;
  /** V1.8: the local market it was made for, as recorded (absent or null for Global). */
  market?: { code: string; name: string } | null;
  auto_edit: boolean;
  /** A draft whose Auto Edit is prepared and waiting for review. */
  plan_ready: boolean;
  publish: {
    state: PublishState;
    platform: string | null;
    published_at: string | null;
    uploaded_at: string | null;
    privacy: string | null;
    simulated: boolean;
    video_url: string | null;
    job_id: string | null;
  };
  /** Latest reported figures; null fields are "not reported", never 0. */
  performance: {
    content_id: string;
    views: number | null;
    likes: number | null;
    comments: number | null;
    observed_at: string | null;
    simulated: boolean;
    analytics_through: string | null;
  } | null;
  created_at: string;
  updated_at: string;
  rendered_at: string | null;
  /** Hidden from the library by the creator (it shows under Hidden only). */
  hidden?: boolean;
  /** The soonest post waiting for its time; it has not gone out yet. */
  schedule?: { at: string; platform: string } | null;
};

export type ShortDetail = ShortItem & {
  moment: { start_time: number; end_time: number; rank: number; category: string };
  versions: { id: string; number: number; status: ShortStatus; created_at: string }[];
  render: { error_message: string | null; file_size: number | null; progress_percent: number };
  auto_edit_plan_id: string | null;
  /** Whether performance can be shown for this creator (and whether it is simulated). */
  analytics: ShortAnalyticsAccess;
};

export type ShortsLibrary = { shorts: ShortItem[]; truncated: boolean };

// --- status words -----------------------------------------------------------------------------

export type FilterKey = "all" | "drafts" | "ready" | "scheduled" | "published" | "attention" | "hidden";

const STATUS: Record<ShortStatus, { tone: StatusTone; filter: FilterKey | null }> = {
  draft: { tone: "info", filter: "drafts" },
  rendering: { tone: "processing", filter: null },
  ready: { tone: "accent", filter: "ready" },
  publishing: { tone: "processing", filter: null },
  on_youtube: { tone: "success", filter: "published" },
  published: { tone: "success", filter: "published" },
  failed: { tone: "danger", filter: "attention" },
  needs_attention: { tone: "warning", filter: "attention" },
};

/** The status pill's colour. */
export const statusTone = (status: ShortStatus): StatusTone => STATUS[status]?.tone ?? "warning";

/** The status in words (`words` is the interface language's `shorts` catalog; English by default). */
export function statusLabel(status: ShortStatus, words: ShortsWords = ENGLISH): { label: string; tone: StatusTone } {
  if (!STATUS[status]) return { label: words.status.needs_attention, tone: "warning" };
  return { label: words.status[status], tone: STATUS[status].tone };
}

/** One sentence on what is happening or what went wrong, in the creator's words. */
export function statusDetail(item: Pick<ShortItem, "status" | "reason" | "publish" | "plan_ready" | "kind">, words: ShortsWords): string {
  const w = words.detail;
  switch (item.reason) {
    case "render_failed":
      return w.renderFailed;
    case "render_stalled":
      return w.renderStalled;
    case "clip_failed":
      return w.clipFailed;
    case "clip_stalled":
      return w.clipStalled;
    case "publish_failed":
      return w.publishFailed;
    case "publish_stalled":
      return w.publishStalled;
  }
  switch (item.status) {
    case "draft":
      return item.plan_ready ? w.autoEditReady : w.notEdited;
    case "rendering":
      return item.kind === "draft" ? w.cutting : w.rendering;
    case "ready":
      return w.ready;
    case "publishing":
      return publishStage(item.publish.state, words);
    case "on_youtube":
      return w.onYouTube;
    case "published":
      return w.published;
    default:
      return "";
  }
}

/** Real stages only — no invented percentages. */
export function publishStage(state: PublishState, words: ShortsWords): string {
  return words.stage[state] ?? words.stage.not_published;
}

const formats = new Map<string, Intl.DateTimeFormat>();
/** One formatter per interface language and shape (the language can change while the app runs). */
function dateFormat(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const locale = currentFormatLocale();
  const key = `${locale}|${JSON.stringify(options)}`;
  let format = formats.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, options);
    formats.set(key, format);
  }
  return format;
}

/** "Oct 18" this year, "Oct 18, 2025" otherwise (in the interface language). */
export function dayLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const sameYear = date.getFullYear() === now.getFullYear();
  return dateFormat(sameYear ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" }).format(date);
}

const PLATFORM_NAMES: Record<string, string> = { youtube: "YouTube", tiktok: "TikTok", instagram: "Instagram" };
export const platformName = (platform: string) => PLATFORM_NAMES[platform] ?? platform;

/** "Nov 28, 7:00 PM": a day and a time, in the creator's own time zone. */
export function whenLabel(iso: string, now: Date = new Date()): string {
  return `${dayLabel(iso, now)}, ${dateFormat({ hour: "numeric", minute: "2-digit" }).format(new Date(iso))}`;
}

/** The card's last line: where it went and when, or what is happening. */
export function contextLine(item: ShortItem, words: ShortsWords, now: Date = new Date()): string {
  const w = words.context;
  const publish = item.publish;
  const simulated = publish.simulated ? w.simulated : "";
  if (item.schedule) return w.scheduled(platformName(item.schedule.platform), whenLabel(item.schedule.at, now));
  if (item.status === "published" && publish.published_at) return w.published(dayLabel(publish.published_at, now)) + simulated;
  if (item.status === "on_youtube") {
    return (publish.uploaded_at ? w.uploadedOn(dayLabel(publish.uploaded_at, now)) : w.uploaded) + simulated;
  }
  if (item.status === "publishing") return `YouTube · ${publishStage(publish.state, words)}`;
  if (item.status === "draft") return item.plan_ready ? w.autoEditReady : w.started(dayLabel(item.created_at, now));
  if (item.status === "rendering") return statusDetail(item, words);
  return w.updated(dayLabel(item.updated_at, now));
}

// --- filters, search and sort -----------------------------------------------------------------

/** The library's status tabs (worded by `shorts.filters`); `dot` is the status colour shown beside the word. */
export const FILTERS: { key: FilterKey; dot?: string }[] = [
  { key: "all" },
  { key: "drafts", dot: "bg-info" },
  { key: "ready", dot: "bg-accent" },
  { key: "scheduled", dot: "bg-violet" },
  { key: "published", dot: "bg-success" },
  { key: "attention", dot: "bg-danger" },
  { key: "hidden", dot: "bg-subtle" },
];

/** The one tab a Short belongs to besides All: hidden first, then scheduled, then its status. */
function tabOf(item: ShortItem): FilterKey | null {
  if (item.hidden) return "hidden";
  if (item.schedule) return "scheduled";
  return STATUS[item.status]?.filter ?? null;
}

export function matchesFilter(item: ShortItem, filter: FilterKey): boolean {
  if (filter === "all") return !item.hidden; // hidden Shorts live only under Hidden
  return tabOf(item) === filter;
}

export function filterCounts(items: ShortItem[]): Record<FilterKey, number> {
  const counts: Record<FilterKey, number> = { all: 0, drafts: 0, ready: 0, scheduled: 0, published: 0, attention: 0, hidden: 0 };
  for (const item of items) {
    if (!item.hidden) counts.all += 1;
    const key = tabOf(item);
    if (key) counts[key] += 1;
  }
  return counts;
}

/** The projects the library's Shorts come from, by name, for the project filter. */
export function projectsOf(items: ShortItem[]): { id: string; name: string }[] {
  const byId = new Map(items.map((item) => [item.project.id, item.project.name]));
  return [...byId].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
}

const fold = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase();

/** Every word of the query appears in the title, the project or the source file's name. */
export function matchesSearch(item: ShortItem, query: string): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const haystack = fold(`${item.title} ${item.project.name} ${item.source.filename}`);
  return words.every((word) => haystack.includes(word));
}

export type SortKey = "updated" | "newest" | "oldest" | "published";

/** The sort orders (worded by `shorts.sorts`). */
export const SORTS: { key: SortKey }[] = [{ key: "updated" }, { key: "newest" }, { key: "oldest" }, { key: "published" }];

const time = (iso: string | null) => (iso ? Date.parse(iso) : Number.NEGATIVE_INFINITY);
const onYouTubeAt = (item: ShortItem) => time(item.publish.published_at ?? item.publish.uploaded_at);

export function sortShorts(items: ShortItem[], sort: SortKey): ShortItem[] {
  const by: Record<SortKey, (a: ShortItem, b: ShortItem) => number> = {
    updated: (a, b) => time(b.updated_at) - time(a.updated_at),
    newest: (a, b) => time(b.created_at) - time(a.created_at),
    oldest: (a, b) => time(a.created_at) - time(b.created_at),
    // Published first, most recent first; the rest keep their most recent activity order.
    published: (a, b) => onYouTubeAt(b) - onYouTubeAt(a) || time(b.updated_at) - time(a.updated_at),
  };
  return [...items].sort((a, b) => by[sort](a, b) || a.id.localeCompare(b.id));
}

export function visibleShorts(items: ShortItem[], filter: FilterKey, query: string, sort: SortKey, project: string | null = null): ShortItem[] {
  return sortShorts(
    items.filter((item) => matchesFilter(item, filter) && matchesSearch(item, query) && (!project || item.project.id === project)),
    sort,
  );
}

// --- where things go --------------------------------------------------------------------------

export const shortHref = (id: string) => `/shorts/${id}`;
export const editorHref = (item: Pick<ShortItem, "project" | "clip_id" | "edit_id">) =>
  `/projects/${item.project.id}/clips/${item.clip_id}${item.edit_id ? `?edit=${item.edit_id}` : ""}`;
export const createHref = (item: Pick<ShortItem, "project" | "clip_id">) => `/projects/${item.project.id}/clips/${item.clip_id}/create`;
export const autoEditHref = (item: Pick<ShortItem, "project" | "clip_id">) => `/projects/${item.project.id}/clips/${item.clip_id}/auto-edit`;
export const momentsHref = (item: Pick<ShortItem, "project">) => `/projects/${item.project.id}/clips`;
export const analyticsHref = (contentId: string) => `/analytics/${contentId}`;

/** Where "continue editing" goes: the waiting Auto Edit, the guided creation, or the editor. */
export function continueHref(item: ShortItem): string {
  if (item.kind === "draft") return item.plan_ready ? autoEditHref(item) : createHref(item);
  return editorHref(item);
}

export type ShortAction = "continue" | "publish" | "schedule" | "performance" | "fix_render" | "fix_publish" | "retry_cut" | "edit" | "download" | "analytics" | "project" | "hide" | "show";

type Labelled = { action: ShortAction; label: string };

/** The one primary action for a state (null while there is nothing to do but wait). */
export function primaryAction(item: ShortItem, words: ShortsWords): Labelled | null {
  const w = words.actions;
  switch (item.status) {
    case "draft":
      return { action: "continue", label: w.continueEditing };
    case "ready":
      return { action: "publish", label: w.publish };
    case "published":
    case "on_youtube":
      return { action: "performance", label: w.viewPerformance };
    case "failed":
    case "needs_attention":
      if (item.reason === "publish_failed" || item.reason === "publish_stalled") return { action: "fix_publish", label: w.fixIssue };
      if (item.reason === "clip_failed" || item.reason === "clip_stalled") return { action: "retry_cut", label: w.fixIssue };
      return { action: "fix_render", label: w.fixIssue };
    default:
      return null;
  }
}

/** The overflow menu: only actions valid now (no disabled entries). */
export function menuActions(item: ShortItem, words: ShortsWords): Labelled[] {
  const w = words.actions;
  const actions: Labelled[] = [];
  if (item.kind === "short") actions.push({ action: "edit", label: w.edit });
  else if (item.status === "draft") actions.push({ action: "continue", label: w.continueEditing });
  if (item.kind === "short" && item.preview === "short") actions.push({ action: "download", label: w.download });
  if (item.status === "ready") actions.push({ action: "publish", label: w.publish });
  if (item.performance) actions.push({ action: "analytics", label: w.viewAnalytics });
  actions.push({ action: "project", label: w.openProject });
  actions.push(item.hidden ? { action: "show", label: w.showInLibrary } : { action: "hide", label: w.hide });
  return actions;
}

/** The few buttons always on a card: what most Shorts in that state need next. */
export function quickActions(item: ShortItem, words: ShortsWords): Labelled[] {
  const w = words.actions;
  if (item.hidden) return [{ action: "show", label: w.show }];
  const actions: Labelled[] = [];
  if (item.status === "ready" && !item.schedule) {
    actions.push({ action: "publish", label: w.publish }, { action: "schedule", label: w.schedule });
  } else if (item.schedule) {
    actions.push({ action: "schedule", label: w.changeTime });
  } else if (item.status === "draft") {
    actions.push({ action: "continue", label: w.edit });
  } else if (item.performance) {
    actions.push({ action: "analytics", label: w.analytics });
  }
  if (item.kind === "short" && item.preview === "short") actions.push({ action: "download", label: w.download });
  return actions.slice(0, 3);
}

/** "Lava jump, Published, 0:42, from Speedrun Fails": a card's accessible name. */
export function cardLabel(item: ShortItem, words: ShortsWords): string {
  const parts = [`${item.title}`, statusLabel(item.status, words).label];
  if (item.duration_seconds) parts.push(clock(item.duration_seconds));
  return words.card.label(parts.join(", "), item.project.name);
}

/** "0:42" / "1:05:09". */
export function clock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

// --- the Short's publishing panel -------------------------------------------------------------

export type PublishingView = {
  state: PublishState;
  pill: { label: string; tone: StatusTone };
  /** The connection, in words. */
  connection: string;
  stage: string;
  /** The one action that fits now (nothing while an upload runs or once YouTube has it). */
  action: "connect" | "publish" | "publish_again" | null;
  reconnect: boolean;
  showMetadata: boolean;
  publishedOn: "published" | "uploaded" | null;
  date: string | null;
};

/** A publish attempt's state in the library's terms (same rules as the server's). */
export function jobState(job: PublishJob): PublishState {
  switch (job.status) {
    case "published":
      return "published";
    case "uploaded":
    case "processing":
      return job.awaiting_processing ? "processing" : "on_youtube";
    case "failed":
    case "provider_failed":
      return "failed";
    case "uploading":
      return job.is_stale ? "stalled" : "uploading";
    default:
      return job.is_stale ? "stalled" : "preparing";
  }
}

type PillWord = keyof ShortsWords["publishing"]["pill"];
const PILLS: Record<PublishState, { word: PillWord; tone: StatusTone }> = {
  not_published: { word: "not_published", tone: "neutral" },
  preparing: { word: "publishing", tone: "processing" },
  uploading: { word: "publishing", tone: "processing" },
  processing: { word: "publishing", tone: "processing" },
  on_youtube: { word: "on_youtube", tone: "success" },
  published: { word: "published", tone: "success" },
  stalled: { word: "stalled", tone: "warning" },
  failed: { word: "failed", tone: "danger" },
};

const HELD: PublishState[] = ["published", "on_youtube", "processing"];

/**
 * What the publishing panel shows. `job` is the newest attempt (it updates live); once YouTube
 * has the video from an earlier attempt, that outranks it — exactly like the library's status.
 */
export function publishingView(
  short: Pick<ShortItem, "publish">,
  panel: PublishPanel,
  job: PublishJob | null,
  words: ShortsWords,
): PublishingView {
  const w = words.publishing;
  const held = HELD.includes(short.publish.state) && (!job || job.id !== short.publish.job_id);
  const state = held || !job ? short.publish.state : jobState(job);
  const connection = panel.connection;
  const connected = connection?.status === "connected";
  const connectionText = !panel.enabled
    ? w.notEnabled
    : !connection
      ? w.notConnected
      : connected
        ? connection.account_title
          ? w.connectedAs(connection.account_title)
          : w.connected
        : w.needsReconnecting;
  let action: PublishingView["action"] = null;
  const settled = state === "not_published" || state === "failed";
  if (panel.enabled && settled) {
    if (!connected) action = "connect";
    else if (state === "not_published" && panel.edit_ready) action = "publish";
    else if (state === "failed" && job && !job.retryable) action = "publish_again";
  }
  const publishedOn = state === "published" ? "published" : state === "on_youtube" ? "uploaded" : null;
  const date =
    state === "published"
      ? (job?.status === "published" ? job.published_at : null) ?? short.publish.published_at
      : state === "on_youtube"
        ? (job && jobState(job) === "on_youtube" ? job.completed_at : null) ?? short.publish.uploaded_at
        : null;
  return {
    state,
    pill: { label: w.pill[PILLS[state].word], tone: PILLS[state].tone },
    connection: connectionText,
    stage: publishStage(state, words),
    action,
    reconnect: Boolean(connection && !connected),
    showMetadata: Boolean(job) && state !== "not_published",
    publishedOn,
    date,
  };
}

// --- the Short's performance ------------------------------------------------------------------

export type ShortAnalyticsAccess = {
  enabled: boolean;
  connected: boolean;
  connection_status: string | null;
  analytics_access: boolean;
  simulated: boolean;
};

type Daily = { date: string; watch_time_seconds: number | null; subscribers_gained: number | null };
type Detail = { processed_through: string | null; counters_observed_at: string | null; daily: Daily[] };

function reportingDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(currentFormatLocale(), { month: "short", day: "numeric", timeZone: "UTC" });
}

/** Whether new figures can arrive (otherwise the panel offers to connect analytics). */
export const analyticsReady = (access: ShortAnalyticsAccess | null) =>
  Boolean(access?.enabled && access.connected && access.analytics_access && access.connection_status === "connected");

/** How fresh the figures are, or why there are none — always one plain line. */
export function performanceFreshness(access: ShortAnalyticsAccess | null, detail: Detail | null, words: ShortsWords): string {
  const w = words.performance;
  const kept = detail?.processed_through ? w.kept(reportingDay(detail.processed_through)) : "";
  if (!access || !access.enabled) return `${w.notAvailable}${kept}`;
  if (!access.connected || !access.analytics_access) return `${w.notConnected}${kept || w.connectHint}`;
  if (access.connection_status !== "connected") return `${w.paused}${kept}`;
  if (detail?.processed_through) return w.updatedThrough(reportingDay(detail.processed_through));
  return w.waiting;
}

/** "1 h 12 min" / "35 min" / "48 s". */
export function watchTime(seconds: number): string {
  const total = Math.round(seconds);
  if (total < 60) return `${total} s`;
  const h = Math.floor(total / 3600);
  const m = Math.round((total % 3600) / 60);
  return h ? `${h} h ${m} min` : `${m} min`;
}

/** Totals over the days YouTube reported ("—" when no day reported the figure) and the first
 * seven reporting days, for the chart. */
export function performanceTotals(detail: Detail): { watchTime: string; subscribers: string; firstWeek: Set<string> } {
  let time: number | null = null;
  let subscribers: number | null = null;
  for (const day of detail.daily) {
    if (day.watch_time_seconds !== null) time = (time ?? 0) + day.watch_time_seconds;
    if (day.subscribers_gained !== null) subscribers = (subscribers ?? 0) + day.subscribers_gained;
  }
  const days = [...new Set(detail.daily.map((day) => day.date))].sort().slice(0, 7);
  return {
    watchTime: time === null ? "—" : watchTime(time),
    subscribers: subscribers === null ? "—" : new Intl.NumberFormat(currentFormatLocale()).format(subscribers),
    firstWeek: new Set(days),
  };
}

type InsightLike = { id: string; statement: string; dismissed: boolean; group: { id: string }[]; comparison: { id: string }[] };

/** Observed patterns whose evidence includes this Short (never dismissed ones, at most two). */
export function relatedInsights<T extends InsightLike>(insights: { insights: T[] }, contentId: string): T[] {
  return insights.insights
    .filter((insight) => !insight.dismissed && insight.group.some((short) => short.id === contentId))
    .slice(0, 2);
}

// --- review queue -----------------------------------------------------------------------------

export const REVIEW_HREF = "/shorts/review";

/**
 * The Shorts waiting to be posted, newest render first: rendered, ready, not scheduled and not
 * hidden. The same set as the Ready tab, so the two never disagree.
 */
export function reviewQueue(items: ShortItem[]): ShortItem[] {
  const when = (item: ShortItem) => item.rendered_at ?? item.updated_at;
  return items
    .filter((item) => item.kind === "short" && item.edit_id && item.preview === "short" && matchesFilter(item, "ready"))
    .sort((a, b) => when(b).localeCompare(when(a)));
}

/** The first of the creator's free posting times not already taken in this review (or null). */
export function nextFreeSlot(upcoming: string[], taken: string[], now: Date = new Date()): string | null {
  const used = new Set(taken.map((at) => new Date(at).getTime()));
  return upcoming.find((at) => new Date(at).getTime() > now.getTime() && !used.has(new Date(at).getTime())) ?? null;
}

export type ReviewOutcome = "published" | "scheduled" | "skipped";

/** "2 scheduled, 1 published, 1 skipped" in a fixed order; "Nothing posted yet" for none. */
export function reviewSummary(outcomes: Record<string, ReviewOutcome>, words: ShortsWords): string {
  const count = (kind: ReviewOutcome) => Object.values(outcomes).filter((value) => value === kind).length;
  const parts = (["scheduled", "published", "skipped"] as const)
    .map((kind) => [kind, count(kind)] as const)
    .filter(([, n]) => n > 0)
    .map(([kind, n]) => words.review.counts[kind](n));
  return parts.length ? parts.join(", ") : words.review.nothingPosted;
}

/** The next Short to review after `index`, skipping ones already handled (null at the end). */
export function nextToReview(queue: ShortItem[], index: number, outcomes: Record<string, ReviewOutcome>): number | null {
  for (let step = 1; step <= queue.length; step += 1) {
    const candidate = (index + step) % queue.length;
    if (!(queue[candidate].id in outcomes)) return candidate;
  }
  return null;
}

/**
 * The queue after fresh data: unchanged while a review is under way (posting never reorders it),
 * with Shorts that became ready since added at the end. Without a review under way, the fresh queue.
 */
export function mergeQueue(previous: ShortItem[] | null, fresh: ShortItem[], reviewing: boolean): ShortItem[] {
  if (!previous || !reviewing) return fresh;
  const known = new Set(previous.map((item) => item.id));
  const added = fresh.filter((item) => !known.has(item.id));
  return added.length ? [...previous, ...added] : previous;
}
