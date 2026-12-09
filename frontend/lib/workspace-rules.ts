// Pure workspace rules (no React, no fetch): from a project's real state to the one next step a
// creator should take, the continue-working cards on Home, and where the project is in the
// workflow. Facts come from GET /projects/{id}/summary; nothing here invents state.

import type { ShortStatus } from "./shorts-rules.ts";

export type SourceSummary = { id: string; filename: string; status: string; duration_seconds: number | null };
export type CandidateSummary = {
  id: string;
  rank: number;
  title: string;
  start_time: number;
  end_time: number;
  duration_seconds: number;
  category: string;
  overall_score: number;
};
export type ShortSummary = {
  edit_id: string;
  clip_id: string;
  clip_title: string;
  status: string;
  layout: string;
  captions_enabled: boolean;
  caption_style: string | null;
  duration_seconds: number | null;
  /** YouTube confirmed the upload; never an upload still in flight. */
  published: boolean;
  /** The Shorts library's one status (lib/shorts-rules.ts puts it into words). */
  short_status: ShortStatus;
  created_at: string;
  updated_at: string;
  /** Its number among its clip's versions (as the Shorts library numbers them). */
  version?: { number: number; count: number } | null;
};

/** A version's number ("v11" on a tile, "version 11 of 11" for screen readers) — only when the
 * clip has more than one version (a lone Short needs no number). */
export function versionTag(version: ShortSummary["version"]): { number: number; count: number } | null {
  if (!version || version.count < 2) return null;
  return { number: version.number, count: version.count };
}
export type ProjectSummary = {
  id: string;
  name: string;
  created_at: string;
  last_activity_at: string;
  source: SourceSummary | null;
  transcript: { status: string; progress_percent: number } | null;
  detection: {
    run_id: string;
    status: string;
    candidates: number;
    undecided: number;
    saved: number;
    dismissed: number;
    top: CandidateSummary[];
  } | null;
  clips: { total: number; ready: number; working: number; failed: number; latest_ready_id: string | null };
  shorts: { total: number; ready: number; working: number; failed: number; recent: ShortSummary[] };
  plans: { ready: number; latest_ready: { plan_id: string; clip_id: string; recipe: string } | null };
  published: { uploads: number; working: number; failed: number; with_analytics: number; last_synced_at: string | null };
  /** The next best step, decided by the server (one rule set for Home, the Overview and the Copilot). */
  next_action: NextAction;
};
export type HomeShort = ShortSummary & { project_id: string; project_name: string };
export type ContinueItem = NextAction & { project_id: string; project_name: string };
export type Home = {
  projects: ProjectSummary[];
  project_count: number;
  recent_shorts: HomeShort[];
  /** Home's *Continue working*: each project's next step, problems first (server order). */
  continue_items: ContinueItem[];
};

export type ActionTone = "attention" | "action" | "waiting" | "done";
export type NextAction = {
  /** A stable identifier (tests, analytics of the UI itself — never shown). */
  key: string;
  title: string;
  description: string;
  /** The button label; null while PeakSift is working and nothing is needed. */
  cta: string | null;
  href: string;
  tone: ActionTone;
};

export const editorLink = (projectId: string, clipId: string, editId?: string) =>
  `/projects/${projectId}/clips/${clipId}${editId ? `?edit=${editId}` : ""}`;

/** Where the project is: Source → Clips → Edit → Publish → Learn (the furthest stage reached). */
export const STAGES = ["Source", "Clips", "Edit", "Publish", "Learn"] as const;
export function projectStage(p: ProjectSummary): number {
  if (p.published.with_analytics > 0) return 4;
  if (p.published.uploads > 0) return 3;
  if (p.shorts.total > 0 || p.clips.total > 0) return 2;
  if (p.detection || p.transcript?.status === "completed") return 1;
  return 0;
}

export type RelativeTime =
  | { kind: "justNow" }
  | { kind: "minutes"; n: number }
  | { kind: "hours"; n: number }
  | { kind: "yesterday" }
  | { kind: "days"; n: number }
  | { kind: "date"; iso: string };

/** Just now, minutes ago, hours ago, yesterday, days ago, then the date (worded by the screen). */
export function relativeTime(iso: string, now: Date = new Date()): RelativeTime {
  const seconds = Math.max(0, (now.getTime() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return { kind: "justNow" };
  if (seconds < 3600) return { kind: "minutes", n: Math.floor(seconds / 60) };
  if (seconds < 86400) return { kind: "hours", n: Math.floor(seconds / 3600) };
  const days = Math.floor(seconds / 86400);
  if (days === 1) return { kind: "yesterday" };
  if (days < 7) return { kind: "days", n: days };
  return { kind: "date", iso };
}

/**
 * A creator-friendly word for a moment's place in the ranking, grounded in the run's own rank
 * and its 0–100 editorial score (never a prediction of views).
 */
export type MomentLabel = "topPick" | "strongMoment" | "worthReviewing";
export function momentLabel(rank: number, score: number): MomentLabel {
  if (rank === 1) return "topPick";
  if (score >= 75) return "strongMoment";
  return "worthReviewing";
}

/** 112 → "1:52"; 3725 → "1:02:05". */
export function clock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

const LAYOUTS = ["smart_reframe", "center_crop", "blur_background", "fit", "manual_crop", "split", "facecam"] as const;
export type ShortLayout = (typeof LAYOUTS)[number] | "vertical";

/** What tells two versions of one clip apart (worded "Blur background · Minimal captions"): the
 * layout (or "vertical" for one this screen does not know), and the caption style's name, "" for
 * captions without a style, or null without captions. */
export function shortLabel(short: Pick<ShortSummary, "layout" | "captions_enabled" | "caption_style">): {
  layout: ShortLayout;
  captions: string | null;
} {
  const layout = (LAYOUTS as readonly string[]).includes(short.layout) ? (short.layout as ShortLayout) : "vertical";
  if (!short.captions_enabled) return { layout, captions: null };
  const style = short.caption_style ? short.caption_style.charAt(0).toUpperCase() + short.caption_style.slice(1) : "";
  return { layout, captions: style };
}

export type StartStep = { key: "upload" | "moments" | "short"; done: boolean };

/** The first-run checklist on Home, from real progress only; complete once a Short is ready. */
export function gettingStarted(home: Home): { steps: StartStep[]; complete: boolean } {
  const short = home.recent_shorts.length > 0 || home.projects.some((p) => p.shorts.ready > 0);
  const moments = short || home.projects.some((p) => p.detection?.status === "completed" && p.detection.candidates > 0);
  const upload = moments || home.projects.some((p) => p.source !== null);
  const steps: StartStep[] = [
    { key: "upload", done: upload },
    { key: "moments", done: moments },
    { key: "short", done: short },
  ];
  return { steps, complete: short };
}

/** "amine.k@example.com" → "Amine.k": a friendly name from the sign-in email (no profile names yet). */
export function displayName(email: string): string {
  const local = email.split("@")[0] ?? "";
  return local ? local.charAt(0).toUpperCase() + local.slice(1) : "";
}

const MOMENT_STEPS = new Set(["review-clips", "create-short", "clip-working", "find-clips"]);
const SHORT_STEPS = new Set(["plan-ready", "short-failed", "rendering", "upload-failed", "uploading", "short-ready", "published"]);

export type ContinueVisual =
  | { kind: "moments"; moments: CandidateSummary[]; count: number }
  | { kind: "short"; short: ShortSummary }
  | { kind: "source" }
  | { kind: "none" };

/** What a Home "Continue working" card shows for a next step, from the project's real data:
 * the moments waiting, the Short in question, or the source video. */
export function continueVisual(key: string, project: ProjectSummary | undefined): ContinueVisual {
  if (!project) return { kind: "none" };
  const top = project.detection?.top ?? [];
  if (MOMENT_STEPS.has(key) && top.length) {
    return { kind: "moments", moments: top.slice(0, 3), count: project.detection?.candidates ?? top.length };
  }
  const short = project.shorts.recent[0];
  if (SHORT_STEPS.has(key) && short) return { kind: "short", short };
  return project.source && project.source.status !== "failed" ? { kind: "source" } : { kind: "none" };
}

export type FlowState = "done" | "current" | "working" | "attention" | "upcoming";
/** One short line under a step's title, from the project's real state (worded by the screen). */
export type FlowDetail =
  | "addVideo"
  | "tryAnotherFile"
  | "videoAdded"
  | "preparingVideo"
  | "transcriptReady"
  | "needsAnotherTry"
  | "transcribing"
  | "getTheWords"
  | "moments"
  | "noneStoodOut"
  | "findingMoments"
  | "bestMoments"
  | "shortsReady"
  | "rendering"
  | "renderNeedsAttention"
  | "pickMoment"
  | "onYouTube"
  | "uploading"
  | "uploadNeedsAttention"
  | "polish";
export type FlowStep = {
  key: "upload" | "transcribe" | "moments" | "short" | "publish";
  detail: FlowDetail;
  /** The number a detail counts ("4 moments", "2 Shorts ready"). */
  count?: number;
  state: FlowState;
};

/**
 * The project's workflow in creator words — Upload → Transcribe → Find moments → Create Short →
 * Edit & publish — each step's state read from the real summary (never guessed).
 */
export function workflowSteps(p: ProjectSummary): FlowStep[] {
  const source = p.source;
  const sourceReady = source?.status === "ready";
  const upload: FlowStep = !source
    ? { key: "upload", detail: "addVideo", state: "current" }
    : source.status === "failed"
      ? { key: "upload", detail: "tryAnotherFile", state: "attention" }
      : sourceReady
        ? { key: "upload", detail: "videoAdded", state: "done" }
        : { key: "upload", detail: "preparingVideo", state: "working" };

  const t = p.transcript?.status;
  const transcribe: FlowStep =
    t === "completed"
      ? { key: "transcribe", detail: "transcriptReady", state: "done" }
      : t === "failed"
        ? { key: "transcribe", detail: "needsAnotherTry", state: "attention" }
        : t
          ? { key: "transcribe", detail: "transcribing", state: "working" }
          : { key: "transcribe", detail: "getTheWords", state: sourceReady ? "current" : "upcoming" };

  const d = p.detection;
  const moments: FlowStep =
    d?.status === "completed"
      ? d.candidates > 0
        ? { key: "moments", detail: "moments", count: d.candidates, state: "done" }
        : { key: "moments", detail: "noneStoodOut", state: "attention" }
      : d?.status === "failed"
        ? { key: "moments", detail: "needsAnotherTry", state: "attention" }
        : d
          ? { key: "moments", detail: "findingMoments", state: "working" }
          : { key: "moments", detail: "bestMoments", state: t === "completed" ? "current" : "upcoming" };

  const s = p.shorts;
  const short: FlowStep =
    s.ready > 0
      ? { key: "short", detail: "shortsReady", count: s.ready, state: "done" }
      : s.working > 0 || p.clips.working > 0
        ? { key: "short", detail: "rendering", state: "working" }
        : s.failed > 0
          ? { key: "short", detail: "renderNeedsAttention", state: "attention" }
          : { key: "short", detail: "pickMoment", state: moments.state === "done" ? "current" : "upcoming" };

  const u = p.published;
  const publish: FlowStep =
    u.uploads > 0
      ? { key: "publish", detail: "onYouTube", state: "done" }
      : u.working > 0
        ? { key: "publish", detail: "uploading", state: "working" }
        : u.failed > 0
          ? { key: "publish", detail: "uploadNeedsAttention", state: "attention" }
          : { key: "publish", detail: "polish", state: s.ready > 0 ? "current" : "upcoming" };

  return [upload, transcribe, moments, short, publish];
}
