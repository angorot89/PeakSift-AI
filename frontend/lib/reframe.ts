import { apiFetch, postJson } from "@/lib/api";
import { stageRanks } from "@/lib/status-sync";

export type ReframeStatus = "queued" | "sampling" | "detecting" | "tracking" | "planning" | "completed" | "failed";
export type ConfidenceLevel = "high" | "mixed" | "fallback";

/** A smart-reframing analysis as the API reports it (no task ids, paths or model details). */
export type ReframeAnalysis = {
  id: string;
  clip_id: string;
  status: ReframeStatus;
  progress_percent: number;
  attempt: number;
  is_stale: boolean;
  provider: string;
  algorithm_version: string;
  sample_fps: number;
  target_aspect_ratio: string;
  source_width: number | null;
  source_height: number | null;
  overall_confidence: number | null;
  confidence_level: ConfidenceLevel | null;
  frames_sampled: number | null;
  detections_count: number | null;
  tracks_count: number | null;
  subject_switches: number | null;
  fallback_fraction: number | null;
  error_code: string | null;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
};

/** One crop-path point: clip-local seconds, fractions of the display-oriented source frame. */
export type CropKeyframe = {
  timestamp: number;
  center_x: number;
  center_y: number;
  crop_width: number;
  crop_height: number;
  confidence: number;
  mode: "tracked" | "group" | "fallback";
};

export type CropPath = {
  analysis_id: string;
  source_width: number;
  source_height: number;
  target_aspect_ratio: string;
  keyframes: CropKeyframe[];
};

const ACTIVE: ReframeStatus[] = ["queued", "sampling", "detecting", "tracking", "planning"];
export const isAnalysisActive = (status: ReframeStatus) => ACTIVE.includes(status);
/** Status order within one analysis attempt (see lib/status-sync.ts). */
export const ANALYSIS_STAGES = stageRanks(ACTIVE, ["completed", "failed"]);

const base = (projectId: string, videoId: string, clipId: string) =>
  `/projects/${projectId}/videos/${videoId}/clips/${clipId}/reframe`;

/** The analysis for the server's current configuration, or null when there is none yet
 * (asked with `optional=true`, so "none yet" is an answer, not a failed request). */
export const getCurrentAnalysis = (projectId: string, videoId: string, clipId: string) =>
  apiFetch<ReframeAnalysis | null>(`${base(projectId, videoId, clipId)}/current?optional=true`);

export const startAnalysis = (projectId: string, videoId: string, clipId: string) =>
  postJson<ReframeAnalysis>(base(projectId, videoId, clipId), undefined);

export const getAnalysis = (projectId: string, videoId: string, clipId: string, id: string) =>
  apiFetch<ReframeAnalysis>(`${base(projectId, videoId, clipId)}/${id}`);

export const getCropPath = (projectId: string, videoId: string, clipId: string, id: string) =>
  apiFetch<CropPath>(`${base(projectId, videoId, clipId)}/${id}/path`);

export const retryAnalysis = (projectId: string, videoId: string, clipId: string, id: string) =>
  postJson<ReframeAnalysis>(`${base(projectId, videoId, clipId)}/${id}/retry`, undefined);

/** Why an analysis failed, as a kind the editor words (infrastructure detail stays
 * server-side; a broken detector is never reported as "no faces": the analysis failed). */
export type AnalysisErrorKind = "unavailable" | "detectorFailed" | "unreadable" | "timeout" | "queue" | "other";
export function analysisErrorKind(analysis: ReframeAnalysis): AnalysisErrorKind {
  switch (analysis.error_code) {
    case "detector_unavailable":
    case "ffmpeg_missing":
    case "ffprobe_missing":
      return "unavailable";
    case "detector_failed":
      return "detectorFailed";
    case "clip_missing":
    case "source_missing":
    case "clip_not_ready":
    case "source_unreadable":
    case "sampling_failed":
      return "unreadable";
    case "sampling_timeout":
    case "time_limit":
      return "timeout";
    case "queue_unavailable":
      return "queue";
    default:
      return "other";
  }
}

/** The renderer's semantics: linear interpolation between keyframes, held at both ends. */
export function cropCenterAt(keyframes: CropKeyframe[], t: number): { x: number; y: number } {
  if (keyframes.length === 0) return { x: 0.5, y: 0.5 };
  const first = keyframes[0];
  const last = keyframes[keyframes.length - 1];
  if (t <= first.timestamp) return { x: first.center_x, y: first.center_y };
  if (t >= last.timestamp) return { x: last.center_x, y: last.center_y };
  let lo = 0;
  let hi = keyframes.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (keyframes[mid].timestamp <= t) lo = mid;
    else hi = mid;
  }
  const a = keyframes[lo];
  const b = keyframes[hi];
  const f = b.timestamp > a.timestamp ? (t - a.timestamp) / (b.timestamp - a.timestamp) : 0;
  return { x: a.center_x + (b.center_x - a.center_x) * f, y: a.center_y + (b.center_y - a.center_y) * f };
}

/** The fixed 9:16 crop for a source (fractions), matching the backend's CropGeometry. */
export function cropGeometry(width: number, height: number) {
  const ratio = 9 / 16;
  const source = width / height;
  if (Math.abs(source - ratio) / ratio < 1e-3) return { cropWidth: 1, cropHeight: 1, axis: null as null };
  if (source > ratio) return { cropWidth: Math.min(1, (height * ratio) / width), cropHeight: 1, axis: "x" as const };
  return { cropWidth: 1, cropHeight: Math.min(1, width / ratio / height), axis: "y" as const };
}

/** Clamp a focal point to a crop centre that keeps the crop inside the source. */
export function clampedCenter(width: number, height: number, focusX: number, focusY: number) {
  const g = cropGeometry(width, height);
  return {
    x: Math.min(1 - g.cropWidth / 2, Math.max(g.cropWidth / 2, focusX)),
    y: Math.min(1 - g.cropHeight / 2, Math.max(g.cropHeight / 2, focusY)),
  };
}
