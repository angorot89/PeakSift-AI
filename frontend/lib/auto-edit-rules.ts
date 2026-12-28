/** Auto Edit: plan types and the pure display rules (stages, sections, honest notes).
 * No imports: unit-tested with node --test. The API is the authority on every value. */
export type RecipeName = "clean" | "punchy" | "story" | "minimal";
export type PlanStatus = "queued" | "analyzing" | "planning" | "validating" | "ready" | "applied" | "failed";

export type Recipe = { name: RecipeName; version: string; label: string; description: string };

export type PlanVisualItem = { start: number; end: number; mode: string; asset_name: string; query: string };
export type PlanSection = { choice: string; reason: string; items?: PlanVisualItem[] };
export type SectionKey = "layout" | "captions" | "hook" | "visuals" | "audio";

/** Creator-facing explanations (product copy; never a prompt or a model's reasoning). */
export type PlanExplanations = {
  version: string;
  sections: Partial<Record<SectionKey, PlanSection>>;
  full_frame?: boolean;
  pauses_unchanged?: boolean;
  notes: string[];
  /** V1.7: the template (and brand) the plan started from. */
  template?: { id: string; name: string; version: number; brand: string | null; summary: string };
  /** V1.8: the market the plan was made for, frozen with it. */
  market?: { code: string; name: string };
};

/** What a plan was based on, in plain values (never a score). */
export type PlanConfidence = {
  planner: "local_ai" | "rules";
  fallback: boolean;
  framing: "high" | "mixed" | "fallback" | null;
  word_timing: boolean;
  phrase_timing: boolean;
  broll_method: "local_ai" | "keyword" | "keyword_fallback" | null;
  broll_suggestions: number;
  matched_assets: number;
};

export type AutoEditPlan = {
  id: string;
  clip_id: string;
  status: PlanStatus;
  progress_percent: number;
  attempt: number;
  is_stale: boolean;
  generation: number;
  recipe: RecipeName;
  recipe_version: string;
  recipe_label: string;
  music_asset_id: string | null;
  /** A normal edit configuration (the same snapshot an edit stores), once ready. */
  configuration: Record<string, unknown> | null;
  explanations: PlanExplanations | null;
  confidence: PlanConfidence | null;
  clip_edit_id: string | null;
  error_code: string | null;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  applied_at: string | null;
  /** Patterns from the creator's own shorts this plan was given (only when they asked). */
  performance_hints?: string[] | null;
};

/** Whether patterns from the creator's published shorts can inform a plan right now. */
export type PerformanceContext = { available: boolean; simulated: boolean; sample_size: number; hints: string[] };
export const ACTIVE_PLAN_STATUSES: PlanStatus[] = ["queued", "analyzing", "planning", "validating"];
export const isPlanActive = (status: PlanStatus) => ACTIVE_PLAN_STATUSES.includes(status);

// The plan's sections in display order (the component words them, as the editor's tools).
export const SECTIONS: SectionKey[] = ["layout", "captions", "hook", "visuals", "audio"];

export type StepState = "done" | "current" | "todo" | "failed";
// One step per stage the job really reports (queued/analyzing → planning → validating → ready).
export type PlanStepKey = "understanding" | "choosing" | "checking" | "ready";
export type PlanStep = { step: PlanStepKey; state: StepState };

export const PLAN_STEPS: PlanStepKey[] = ["understanding", "choosing", "checking", "ready"];
const STEP_INDEX: Record<PlanStatus, number> = {
  queued: 0,
  analyzing: 0,
  planning: 1,
  validating: 2,
  ready: 3,
  applied: 3,
  failed: -1,
};

/** Honest stages (the job reports stages, not a percentage of work). */
export function planSteps(status: PlanStatus, failedAt = 0): PlanStep[] {
  const current = STEP_INDEX[status];
  return PLAN_STEPS.map((step, index) => {
    if (status === "failed") return { step, state: index < failedAt ? "done" : index === failedAt ? "failed" : "todo" };
    if (index < current || ((status === "ready" || status === "applied") && index === current)) return { step, state: "done" };
    return { step, state: index === current ? "current" : "todo" };
  });
}

/** Who planned it, said honestly (the component words it). */
export function plannerNote(confidence: PlanConfidence | null): "localAi" | "fallback" | "rules" | null {
  if (!confidence) return null;
  if (confidence.planner === "local_ai") return "localAi";
  if (confidence.fallback) return "fallback";
  return "rules";
}

/** The sections in display order, skipping any the plan does not explain. */
export function planSections(plan: AutoEditPlan): { key: SectionKey; section: PlanSection }[] {
  const sections = plan.explanations?.sections ?? {};
  return SECTIONS.flatMap((key) => {
    const section = sections[key];
    return section ? [{ key, section }] : [];
  });
}

/** One fact a plan was based on (the component words it). */
export type BasedOnFact =
  | { kind: "faceFraming" | "mixedFraming" | "centredFraming" | "wordTiming" | "transcriptTiming" }
  | { kind: "brollSuggestions" | "matchingAssets"; count: number };

/** What the plan was based on, for a short "Based on" line (only facts that are true). */
export function basedOn(confidence: PlanConfidence | null): BasedOnFact[] {
  if (!confidence) return [];
  const facts: BasedOnFact[] = [];
  const framing = { high: "faceFraming", mixed: "mixedFraming", fallback: "centredFraming" } as const;
  if (confidence.framing) facts.push({ kind: framing[confidence.framing] });
  if (confidence.word_timing) facts.push({ kind: "wordTiming" });
  else if (confidence.phrase_timing) facts.push({ kind: "transcriptTiming" });
  if (confidence.broll_suggestions) facts.push({ kind: "brollSuggestions", count: confidence.broll_suggestions });
  if (confidence.matched_assets) facts.push({ kind: "matchingAssets", count: confidence.matched_assets });
  return facts;
}

/** What is still missing that would let Auto Edit do more (offered, never started for you). */
export type MissingInput = "framing" | "wordTiming" | "broll";

export function missingInputs(confidence: PlanConfidence | null): MissingInput[] {
  if (!confidence) return [];
  const missing: MissingInput[] = [];
  if (!confidence.framing) missing.push("framing");
  if (!confidence.word_timing) missing.push("wordTiming");
  if (!confidence.broll_suggestions) missing.push("broll");
  return missing;
}

export function formatSpan(start: number, end: number): string {
  const f = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
  return `${f(start)}–${f(end)}`;
}

/** The editor opened on this plan (or the version made from it), at one tool group. */
export function planEditorLink(
  editorLink: string,
  plan: Pick<AutoEditPlan, "id" | "status" | "clip_edit_id">,
  tool?: SectionKey,
): string {
  const from = plan.status === "applied" && plan.clip_edit_id ? `edit=${plan.clip_edit_id}` : `plan=${plan.id}`;
  return `${editorLink}?${from}${tool ? `&tool=${tool}` : ""}`;
}
