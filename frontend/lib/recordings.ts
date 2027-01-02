import { FIND_CLIPS_HREF, projectHref } from "./navigation.ts";
import { normalize } from "./project-browser.ts";
import type { TranscriptionStatus } from "./transcription.ts";
import type { VideoStatus } from "./videos.ts";

export type Recording = {
  project_id: string;
  project_name: string;
  video_id: string;
  filename: string;
  duration_seconds: number | null;
  video_status: VideoStatus;
  transcript_status: TranscriptionStatus | null;
  speech: "available" | "short" | "none" | "review" | null;
};

export function recordingState(source: Recording) {
  if (source.video_status === "failed") return "unreadable";
  if (source.video_status !== "ready") return "preparing";
  if (source.transcript_status === "failed") return "failed";
  if (!source.transcript_status) return "missing";
  if (source.transcript_status !== "completed") return "transcribing";
  if (source.speech === "available") return "ready";
  if (source.speech === "review") return "review";
  return source.speech === "short" ? "short" : "silent";
}

export function recordingHref(source: Recording) {
  return recordingState(source) === "ready"
    ? FIND_CLIPS_HREF + "?video=" + encodeURIComponent(source.video_id)
    : projectHref(source.project_id, "source");
}

// Only select from the current user's recordings. Never send a URL-supplied ID directly to search.
export function selectedRecording(sources: Recording[], id: string | null) {
  return sources.find((item) => item.video_id === id && recordingState(item) === "ready");
}

export function matchingRecordings(sources: Recording[], query: string, readyOnly: boolean) {
  const needle = normalize(query);
  const ready: Recording[] = [];
  const others: Recording[] = [];
  for (const item of sources) {
    if (needle && !normalize(item.project_name).includes(needle) && !normalize(item.filename).includes(needle)) continue;
    if (recordingState(item) === "ready") ready.push(item);
    else if (!readyOnly) others.push(item);
  }
  // Preserve the server's most-recent-first order within each group.
  return ready.concat(others);
}
