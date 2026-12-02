/** The render bar that follows the creator across pages: which renders it shows and in what
 * words. Real stages and the pipeline's own progress only (never a guessed percentage). A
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

/** The row's words: "Waiting to start", "Rendering · 42%", "Checking the video", "Ready",
 * "Didn't finish", "Stopped responding". */
export function renderLine(item: RenderItem): { text: string; tone: Tone } {
  if (item.status === "ready") return { text: "Ready", tone: "done" };
  if (item.status === "failed") return { text: "Didn't finish", tone: "problem" };
  if (item.stalled) return { text: "Stopped responding", tone: "problem" };
  if (item.status === "queued") return { text: "Waiting to start", tone: "working" };
  if (item.status === "validating") return { text: "Checking the video", tone: "working" };
  return { text: item.progress_percent > 0 ? `Rendering · ${item.progress_percent}%` : "Rendering", tone: "working" };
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

/** "Rendering 2 Shorts", "1 Short ready", "A Short needs attention". */
export function barTitle(items: RenderItem[]): string {
  const working = items.filter((item) => renderLine(item).tone === "working").length;
  if (working) return `Rendering ${working} ${working === 1 ? "Short" : "Shorts"}`;
  const problems = items.filter((item) => renderLine(item).tone === "problem").length;
  const ready = items.length - problems;
  if (ready && !problems) return ready === 1 ? "1 Short ready" : `${ready} Shorts ready`;
  return problems === 1 ? "A Short needs attention" : `${problems} Shorts need attention`;
}

/** What to announce politely when a render finishes, or null. */
export function announcement(before: ReadonlySet<string>, renders: Renders): string | null {
  const done = renders.finished.find((item) => before.has(item.edit_id));
  if (!done) return null;
  return done.status === "ready" ? `Short ready: ${done.clip_title}` : `A Short didn't finish: ${done.clip_title}`;
}
