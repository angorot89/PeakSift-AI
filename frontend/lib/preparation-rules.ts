/** Shared by the single clip composer and moment selection. */
export const BATCH_LIMIT = 10;
export const defaultOptions = { words: true, framing: true, broll: true, tighten: false, zoom: false };
export type DraftOptions = typeof defaultOptions;
export type Preparation = {
  batch_id: string;
  candidate_id: string;
  clip_id: string | null;
  plan_id: string | null;
  stage: "clip" | "analysis" | "planning" | "ready" | "failed";
  checks: Record<"words" | "framing" | "broll", "skipped" | "pending" | "running" | "ready" | "fallback" | "empty">;
};

export const activePreparation = (job: Preparation) => job.stage !== "ready" && job.stage !== "failed";

export function eligibleMoments<T extends { id: string; decision: string }>(items: T[], jobs: Preparation[]) {
  const busy = new Set(jobs.filter(activePreparation).map((job) => job.candidate_id));
  return items.filter((item) => item.decision !== "dismissed" && !busy.has(item.id));
}

export function selection(ids: string[], eligible: { id: string }[]) {
  return eligible.filter((item) => ids.includes(item.id)).slice(0, BATCH_LIMIT).map((item) => item.id);
}

export function timelineChanges(configuration: Record<string, unknown> | null) {
  const removed = (configuration?.cuts as { removed?: unknown[] } | undefined)?.removed;
  const effects = (configuration?.effects as { items?: { kind: string }[] } | undefined)?.items;
  return {
    cuts: removed?.length ?? 0,
    zoom: effects?.some((item) => item.kind === "zoom") ?? false,
  };
}
