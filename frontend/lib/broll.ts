import { apiFetch, postJson } from "@/lib/api";
import type { VisualLayout } from "@/lib/visual-elements";

export type BrollMethod = "local_ai" | "keyword" | "keyword_fallback";
export type BrollStatus = "queued" | "analyzing" | "validating" | "completed" | "failed";
export type SuggestionStatus = "suggested" | "accepted" | "dismissed";

/** One run of B-roll suggestions for a clip (never prompts, scores or provider internals). */
export type BrollAnalysis = {
  id: string;
  clip_id: string;
  status: BrollStatus;
  progress_percent: number;
  attempt: number;
  is_stale: boolean;
  generation: number;
  method: BrollMethod;
  suggestion_count: number | null;
  rejected_count: number | null;
  error_code: string | null;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
};

/** What visual would help, and when (clip-local seconds). */
export type BrollSuggestion = {
  id: string;
  analysis_id: string;
  start: number;
  end: number;
  query: string;
  reason: string;
  status: SuggestionStatus;
  /** The project's visual assets that likely show it (strongest first); offered, never placed. */
  matches: string[];
  /** The same matches with their strength tier and how they matched (absent from older APIs). */
  match_details?: BrollMatch[];
};

/** One offered asset: a tier and the signal, never a score. */
export type BrollMatch = {
  asset_id: string;
  strength: "strong" | "possible";
  method: "visual" | "metadata" | "visual_and_metadata";
  /** Videos matched by what they show: the best scene, in seconds into the video. */
  best_frame_time: number | null;
};

export type BrollState = { analysis: BrollAnalysis | null; suggestions: BrollSuggestion[] };

const base = (projectId: string, videoId: string, clipId: string) =>
  `/projects/${projectId}/videos/${videoId}/clips/${clipId}/broll`;

export const getBrollState = (p: string, v: string, c: string) => apiFetch<BrollState>(base(p, v, c));
export const startBroll = (p: string, v: string, c: string, regenerate = false) =>
  postJson<BrollAnalysis>(`${base(p, v, c)}/analyses`, { regenerate });
export const retryBroll = (p: string, v: string, c: string, analysisId: string) =>
  postJson<BrollAnalysis>(`${base(p, v, c)}/analyses/${analysisId}/retry`, {});
export const setSuggestionStatus = (p: string, v: string, c: string, id: string, status: SuggestionStatus) =>
  apiFetch<BrollSuggestion>(`${base(p, v, c)}/suggestions/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

export const getVisualLayout = () => apiFetch<VisualLayout>("/visual-layout");

export const BROLL_ACTIVE: BrollStatus[] = ["queued", "analyzing", "validating"];

/** The analysis's stage, for the component to word (never a fake percentage); `found` carries
 * the number of suggestions. */
export type BrollStage =
  | { kind: "queued" | "analyzing" | "validating" | "failed" | "none" }
  | { kind: "found"; count: number };

export function brollStage(analysis: BrollAnalysis): BrollStage {
  if (analysis.status === "queued" || analysis.status === "analyzing" || analysis.status === "validating" || analysis.status === "failed")
    return { kind: analysis.status };
  return analysis.suggestion_count ? { kind: "found", count: analysis.suggestion_count } : { kind: "none" };
}

/** Where the suggestions came from, said honestly: a note only for the keyword methods. */
export function methodNote(method: BrollMethod): "keyword" | "keywordFallback" | null {
  if (method === "keyword_fallback") return "keywordFallback";
  if (method === "keyword") return "keyword";
  return null;
}
