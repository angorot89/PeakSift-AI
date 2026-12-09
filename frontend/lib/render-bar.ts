/** The render bar that follows the creator across pages: which renders it shows and what each
 * row says (as kinds; the bar words them). Real stages and the pipeline's own progress only (never a guessed percentage). A
 * finished render shows only if the bar saw it rendering in this visit — it announces what just
 * happened, it is not a history. Pure: unit-tested with node. */

export type RenderItem = {
  edit_id: string;
  clip_id: string;
  project_id: string;
  clip_title: string;
  project_name: string;
  status: "queued" | "rendering" | "validating" | "ready" | "failed";
  progress_percent: number;
  stalled: boolean;
  completed_at: string | null;
};
export type Renders = { active: RenderItem[]; finished: RenderItem[] };

/** How often to ask: often while something renders, rarely otherwise. */
export const POLL_ACTIVE_MS = 3000;
export const POLL_IDLE_MS = 20000;
/** The editor says a render started (the bar asks at once). */
export const RENDER_STARTED_EVENT = "peaksift:render-started";

export type Tone = "working" | "done" | "problem";
export type LineKind = "ready" | "failed" | "stalled" | "waiting" | "checking" | "rendering";

/** The row's state: waiting to start, rendering (with the pipeline's percentage when it reported
 * one, else null), checking the video, ready, didn't finish, stopped responding. */
export function renderLine(item: RenderItem): { kind: LineKind; tone: Tone; percent: number | null } {
  if (item.status === "ready") return { kind: "ready", tone: "done", percent: null };
  if (item.status === "failed") return { kind: "failed", tone: "problem", percent: null };
  if (item.stalled) return { kind: "stalled", tone: "problem", percent: null };
  if (item.status === "queued") return { kind: "waiting", tone: "working", percent: null };
  if (item.status === "validating") return { kind: "checking", tone: "working", percent: null };
  return { kind: "rendering", tone: "working", percent: item.progress_percent > 0 ? item.progress_percent : null };
}

/** Where a row leads: the finished Short, or the editor on that version (to retry or watch). */
export function renderHref(item: RenderItem): string {
  if (item.status === "ready") return `/shorts/${item.edit_id}`;
  return `/projects/${item.project_id}/clips/${item.clip_id}?edit=${item.edit_id}`;
}

/** The clip open in the editor at `pathname`, if any (its own render shows there already). */
export function editorClip(pathname: string): string | null {
  const match = /^\/projects\/[^/]+\/clips\/([^/?#]+)\/?$/.exec(pathname);
  return match ? match[1] : null;
}

/** The rows to show: renders in progress (not the clip open in the editor), then the ones that
 * finished after the bar saw them rendering and that the creator has not dismissed. */
export function barItems(
  renders: Renders | null,
  seen: ReadonlySet<string>,
  dismissed: ReadonlySet<string>,
  here: string | null,
): RenderItem[] {
  if (!renders) return [];
  const elsewhere = (item: RenderItem) => item.clip_id !== here;
  const active = renders.active.filter(elsewhere);
  const finished = renders.finished.filter((item) => seen.has(item.edit_id) && !dismissed.has(item.edit_id) && elsewhere(item));
  return [...active, ...finished];
}

/** What matters most, with how many ("Rendering 2 Shorts", "1 Short ready", "A Short needs
 * attention"). */
export function barTitle(items: RenderItem[]): { kind: "rendering" | "ready" | "attention"; count: number } {
  const working = items.filter((item) => renderLine(item).tone === "working").length;
  if (working) return { kind: "rendering", count: working };
  const problems = items.filter((item) => renderLine(item).tone === "problem").length;
  const ready = items.length - problems;
  if (ready && !problems) return { kind: "ready", count: ready };
  return { kind: "attention", count: problems };
}

/** What to announce politely when a render finishes (ready or not), or null. */
export function announcement(before: ReadonlySet<string>, renders: Renders): { ready: boolean; title: string } | null {
  const done = renders.finished.find((item) => before.has(item.edit_id));
  if (!done) return null;
  return { ready: done.status === "ready", title: done.clip_title };
}
