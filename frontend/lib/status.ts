// Human status language (no React): what a creator reads instead of a job's internal state.
// Waiting · Processing (or the specific step, when that says more) · Ready · Needs attention.
// Returns a kind; components word it from the `status` catalog.

export type StatusTone = "neutral" | "waiting" | "processing" | "success" | "warning" | "danger" | "accent" | "info";

export type StatusKind =
  | "waiting"
  | "processing"
  | "preparingAudio"
  | "transcribing"
  | "readingTranscript"
  | "findingMoments"
  | "checking"
  | "ranking"
  | "rendering"
  | "updating"
  | "ready"
  | "needsAttention";

const PRESENTATION: Record<string, { kind: StatusKind; tone: StatusTone }> = {
  // waiting for a worker
  queued: { kind: "waiting", tone: "waiting" },
  uploaded: { kind: "processing", tone: "processing" },
  // working: the specific step when a creator would recognise it
  processing_metadata: { kind: "processing", tone: "processing" },
  extracting_audio: { kind: "preparingAudio", tone: "processing" },
  transcribing: { kind: "transcribing", tone: "processing" },
  preparing_transcript: { kind: "readingTranscript", tone: "processing" },
  analyzing: { kind: "findingMoments", tone: "processing" },
  validating: { kind: "checking", tone: "processing" },
  ranking: { kind: "ranking", tone: "processing" },
  rendering: { kind: "rendering", tone: "processing" },
  syncing: { kind: "updating", tone: "processing" },
  // done
  ready: { kind: "ready", tone: "success" },
  completed: { kind: "ready", tone: "success" },
  // needs the creator
  failed: { kind: "needsAttention", tone: "danger" },
};

/** The kind and tone of an internal status; a job that stopped reporting needs attention. */
export function humanStatus(status: string, stale = false): { kind: StatusKind; tone: StatusTone } {
  if (stale) return { kind: "needsAttention", tone: "warning" };
  return PRESENTATION[status] ?? { kind: "processing", tone: "processing" };
}
