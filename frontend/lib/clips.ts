import { API_URL, apiFetch, postJson } from "@/lib/api";
import { stageRanks } from "@/lib/status-sync";

export type ClipStatus = "queued" | "rendering" | "validating" | "ready" | "failed";

/** A rendered clip as the API reports it (no storage keys, paths or task ids). */
export type GeneratedClip = {
  id: string;
  candidate_id: string;
  run_id: string;
  video_id: string;
  title: string;
  status: ClipStatus;
  progress_percent: number;
  attempt: number;
  is_stale: boolean;
  start_time: number;
  end_time: number;
  duration_seconds: number;
  render_profile: string;
  content_type: string;
  file_size: number | null;
  width: number | null;
  height: number | null;
  fps: number | null;
  video_codec: string | null;
  audio_codec: string | null;
  error_code: string | null;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
};

export type ClipPage = { total: number; offset: number; limit: number; clips: GeneratedClip[] };

export const ACTIVE_CLIP_STATUSES: ClipStatus[] = ["queued", "rendering", "validating"];
export const isClipActive = (status: ClipStatus) => ACTIVE_CLIP_STATUSES.includes(status);
/** Status order within one render attempt (see lib/status-sync.ts). */
export const CLIP_STAGES = stageRanks(ACTIVE_CLIP_STATUSES, ["ready", "failed"]);

const candidateBase = (projectId: string, videoId: string, runId: string, candidateId: string) =>
  `/projects/${projectId}/videos/${videoId}/clip-detection/${runId}/candidates/${candidateId}/clip`;

export const generateClip = (projectId: string, videoId: string, runId: string, candidateId: string) =>
  postJson<GeneratedClip>(candidateBase(projectId, videoId, runId, candidateId), undefined);

export const retryClip = (projectId: string, videoId: string, runId: string, candidateId: string) =>
  postJson<GeneratedClip>(`${candidateBase(projectId, videoId, runId, candidateId)}/retry`, undefined);

/** The candidate's clip, or null when none has been generated (asked with `optional=true`, so
 * "none yet" is an answer, not a failed request). */
export const getClip = (projectId: string, videoId: string, runId: string, candidateId: string) =>
  apiFetch<GeneratedClip | null>(`${candidateBase(projectId, videoId, runId, candidateId)}?optional=true`);

export function listVideoClips(projectId: string, videoId: string, limit = 100, offset = 0) {
  const params = new URLSearchParams({ offset: String(offset), limit: String(limit) });
  return apiFetch<ClipPage>(`/projects/${projectId}/videos/${videoId}/clips?${params}`);
}

/** Owner-only, Range-capable stream for <video> (the session cookie goes along, same-site). */
export const clipContentUrl = (clipId: string) => `${API_URL}/clips/${clipId}/content`;

/** Same bytes as an attachment with a safe server-chosen filename. */
export const clipDownloadUrl = (clipId: string) => `${API_URL}/clips/${clipId}/download`;

export type ClipErrorKind = "rendererMissing" | "sourceUnreadable" | "outOfRange" | "tooLong" | "notSaved" | "queueBusy" | "unknown";

/** Why a clip render failed, for the creator (worded by the screen); infrastructure details stay
 * server-side. */
export function clipErrorKind(clip: Pick<GeneratedClip, "error_code">): ClipErrorKind {
  switch (clip.error_code) {
    case "ffmpeg_missing":
      return "rendererMissing";
    case "source_missing":
    case "source_unreadable":
    case "video_not_ready":
      return "sourceUnreadable";
    case "invalid_range":
      return "outOfRange";
    case "render_timeout":
    case "time_limit":
      return "tooLong";
    case "storage_failure":
    case "artifact_missing":
      return "notSaved";
    case "queue_unavailable":
      return "queueBusy";
    default:
      return "unknown";
  }
}
