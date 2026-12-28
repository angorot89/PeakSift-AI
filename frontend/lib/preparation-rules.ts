/** Shared by the single clip composer and moment selection. */
export const BATCH_LIMIT = 10;
export const defaultOptions = { words: true, framing: true, broll: true, tighten: false, zoom: false, full_frame: false };
export type DraftOptions = typeof defaultOptions;
export const setups = {
  fast: { recipe: "punchy", options: { ...defaultOptions, tighten: true, zoom: true } },
  podcast: { recipe: "clean", options: { ...defaultOptions, tighten: true, broll: false } },
  gaming: { recipe: "punchy", options: { ...defaultOptions, framing: false, broll: false, full_frame: true } },
  cinematic: { recipe: "story", options: { ...defaultOptions, zoom: true } },
} as const;

export function toggleOption(options: DraftOptions, key: keyof DraftOptions): DraftOptions {
  if (key === "full_frame" && !options.full_frame) {
    return { ...options, full_frame: true, zoom: false, framing: false, broll: false };
  }
  if (["zoom", "framing", "broll"].includes(key)) {
    return { ...options, full_frame: false, [key]: !options[key] };
  }
  return { ...options, [key]: !options[key] };
}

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
