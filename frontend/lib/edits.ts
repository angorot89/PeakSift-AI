import { visualsFromConfiguration, visualsKey, type VisualElementRequest } from "@/lib/visual-elements";
import { API_URL, apiFetch, postJson } from "@/lib/api";
import { audioFromConfiguration, audioParts, normalizeAudio, sameAudio, type AudioRequest } from "@/lib/audio-mix";
import type { CaptionTiming, DynamicPreset, HookPosition, HookStyle } from "@/lib/captions";
import { censorFromConfiguration, censorKey, type CensorSound } from "@/lib/censor";
import { effectsFromConfiguration, effectsKey, type EffectRequest } from "@/lib/effects";
import { regionsFromConfiguration, regionsKey, type Regions } from "@/lib/facecam";
import { correctionsFromConfiguration, correctionsKey } from "@/lib/corrections";
import { lookFromConfiguration, lookKey, lookParts, type LookRequest } from "@/lib/caption-look";
import { handleFromConfiguration, handleKey, type HandleCorner, type HandleTiming } from "@/lib/handle";
import { teaserFromConfiguration, teaserKey } from "@/lib/teaser";
import { cutsFromConfiguration, cutsKey, type Range } from "@/lib/cuts";
import type { Messages } from "@/lib/i18n/en";
import { stageRanks } from "@/lib/status-sync";

/** The editor's words (`useMessages().editor`), for the summaries below. */
type EditorWords = Messages["editor"];

export type EditStatus = "queued" | "rendering" | "validating" | "ready" | "failed";
export type Layout = "center_crop" | "blur_background" | "fit" | "smart_reframe" | "manual_crop" | "split" | "facecam";
/** Clean / Bold / Creator: V0.6 phrase captions (caption_v1, still rendered for existing
 * versions); Focus / Punch / Minimal / Boxed: dynamic word-aware captions (caption_v2). */
export type CaptionStyle = "clean" | "bold" | "creator" | DynamicPreset;
export type CaptionPosition = "top" | "center" | "bottom";

/** The only options the API accepts (it rejects anything else). */
export type EditRequest = {
  aspect_ratio: "9:16";
  layout: Layout;
  captions_enabled: boolean;
  caption_style?: CaptionStyle;
  caption_position?: CaptionPosition;
  /** smart_reframe only: a completed analysis of this clip. */
  reframe_analysis_id?: string;
  /** manual_crop only: the focal point, fractions of the frame (0..1). */
  focus_x?: number;
  focus_y?: number;
  /** Dynamic captions: word-synced (needs a completed word timing track) or phrase timed. */
  caption_timing?: CaptionTiming;
  caption_track_id?: string;
  /** The optional opening hook (plain text, escaped by the server). */
  hook_enabled?: boolean;
  hook_text?: string;
  hook_style?: HookStyle;
  hook_position?: HookPosition;
  hook_duration_seconds?: number;
  /** Optional audio finishing (music, sound effects, levels, normalization). Omitted keeps
   * the clip's own audio exactly as before. */
  audio?: AudioRequest;
  /** Optional B-roll cutaways, picture-in-picture and overlays from the project's visuals. */
  visuals?: { elements: VisualElementRequest[] };
  /** Optional brand identity (logo, caption emphasis, hook accent, end card), validated by the
   * server; copied into the version so later brand changes never alter it. */
  brand?: Record<string, unknown>;
  /** Tighten: parts of the clip left out (clip time); everything else is on the Short's timeline. */
  cuts?: { removed: Range[] };
  /** Censored words (their order in the clip's word timing), bleeped or silenced. */
  censor?: { sound: CensorSound; track_id: string; words: number[] };
  /** Facecam layouts: the facecam and main boxes on the source frame. */
  regions?: Regions;
  /** Caption corrections: the creator's text for words of one word timing track. */
  corrections?: { track_id: string; words: { i: number; text: string }[] };
  /** Caption extras: size, hidden punctuation and big words (of the captions' word timing). */
  caption_look?: LookRequest;
  /** The @handle tag in a corner. */
  handle?: { text: string; corner: HandleCorner; timing: HandleTiming };
  /** The hook clip: a range of the clip (clip time) played first. */
  teaser?: { start: number; end: number };
  /** Zooms, flashes and shakes on the Short's timeline. */
  effects?: { items: EffectRequest[] };
  /** Display only: the template these settings started from. */
  origin_template_id?: string;
};

/** Where a version's settings came from (display only; the render reads the snapshot). */
export type EditOrigin = {
  template?: { id: string; name: string; version: number };
  brand?: { name: string };
  /** V1.8: the market it was made for, frozen with it. */
  market?: { code: string; name: string };
  auto_edit_plan_id?: string;
};

export type ClipEdit = {
  id: string;
  clip_id: string;
  video_id: string;
  status: EditStatus;
  progress_percent: number;
  attempt: number;
  is_stale: boolean;
  configuration: Record<string, unknown>;
  origin?: EditOrigin | null;
  aspect_ratio: string;
  layout: Layout;
  captions_enabled: boolean;
  caption_style: CaptionStyle | null;
  caption_position: CaptionPosition | null;
  caption_renderer: "caption_v1" | "caption_v2" | null;
  caption_timing: CaptionTiming | null;
  caption_track_id: string | null;
  hook_enabled: boolean;
  hook_text: string | null;
  hook_style: HookStyle | null;
  hook_position: HookPosition | null;
  hook_duration_seconds: number | null;
  reframe_analysis_id: string | null;
  focus_x: number | null;
  focus_y: number | null;
  output_width: number;
  output_height: number;
  render_profile: string;
  caption_cue_count: number | null;
  duration_seconds: number | null;
  width: number | null;
  height: number | null;
  fps: number | null;
  file_size: number | null;
  video_codec: string | null;
  audio_codec: string | null;
  error_code: string | null;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
};

export type ClipEditPage = { total: number; offset: number; limit: number; edits: ClipEdit[] };

/** What the layout picker offers; manual crop is chosen inside the Smart reframe panel. */
export type PickableLayout = "center_crop" | "blur_background" | "fit" | "smart_reframe" | "split" | "facecam";

export const LAYOUT_OPTIONS: Array<{ value: PickableLayout; label: string; hint: string }> = [
  { value: "smart_reframe", label: "Smart reframe", hint: "Follows faces with a smooth vertical crop" },
  { value: "center_crop", label: "Center crop", hint: "Fills the vertical screen, edges cropped" },
  { value: "blur_background", label: "Blur background", hint: "Full original frame over a blurred fill" },
  { value: "fit", label: "Fit", hint: "Full original frame on a dark background" },
  { value: "split", label: "Split facecam", hint: "Your camera on top, the game or screen below" },
  { value: "facecam", label: "Facecam corner", hint: "The game fills the screen, your camera on top" },
];

const LAYOUT_LABELS: Record<Layout, string> = {
  smart_reframe: "Smart reframe",
  manual_crop: "Manual crop",
  center_crop: "Center crop",
  blur_background: "Blur background",
  fit: "Fit",
  split: "Split facecam",
  facecam: "Facecam corner",
};

export const STYLE_OPTIONS: Array<{ value: CaptionStyle; label: string; hint: string }> = [
  { value: "clean", label: "Clean", hint: "Regular white, thin outline" },
  { value: "bold", label: "Bold", hint: "Large heavy white, thick outline" },
  { value: "creator", label: "Creator", hint: "Bold yellow on a dark box" },
];

const DYNAMIC_LABELS: Record<DynamicPreset, string> = {
  focus: "Focus",
  punch: "Punch",
  minimal: "Minimal",
  boxed: "Boxed",
  pop: "Pop",
  comic: "Comic",
  bubble: "Bubble",
  one_word: "One word",
  neon: "Neon",
  underline: "Underline",
  reveal: "Reveal",
  headline: "Headline",
  marker: "Marker",
  bold_arabic: "Bold Arabic",
};

export const POSITION_OPTIONS: Array<{ value: CaptionPosition; label: string }> = [
  { value: "top", label: "Top" },
  { value: "center", label: "Center" },
  { value: "bottom", label: "Bottom" },
];

export const layoutLabel = (layout: Layout) => LAYOUT_LABELS[layout] ?? layout;
export const positionLabel = (position: CaptionPosition) =>
  POSITION_OPTIONS.find((o) => o.value === position)?.label ?? position;
export const styleLabel = (style: CaptionStyle) =>
  DYNAMIC_LABELS[style as DynamicPreset] ?? STYLE_OPTIONS.find((o) => o.value === style)?.label ?? style;

export const ACTIVE_EDIT_STATUSES: EditStatus[] = ["queued", "rendering", "validating"];
export const isEditActive = (status: EditStatus) => ACTIVE_EDIT_STATUSES.includes(status);
/** Status order within one render attempt (see lib/status-sync.ts). */
export const EDIT_STAGES = stageRanks(ACTIVE_EDIT_STATUSES, ["ready", "failed"]);

type Described = Pick<
  ClipEdit,
  "layout" | "captions_enabled" | "caption_style" | "caption_position" | "caption_timing" | "hook_enabled"
> &
  Partial<Pick<ClipEdit, "configuration">>;

/** A layout's name in the editor's words. */
export const layoutName = (layout: Layout, words: EditorWords) =>
  layout === "manual_crop" ? words.summary.manualCrop : (words.layouts[layout]?.label ?? layout);

/** "Music · 2 sound effects", "Normalized audio" or "Original audio −3 dB"; null without audio. */
export function audioSummaryIn(audio: AudioRequest | null | undefined, words: EditorWords): string | null {
  const w = words.summary;
  const parts = audioParts(audio);
  if (!parts) return null;
  return parts
    .map((part) =>
      part.kind === "soundEffects" ? w.soundEffects(part.count) : part.kind === "originalAudio" ? w.originalAudio(part.level) : w[part.kind],
    )
    .join(" · ");
}

/** "Large captions · Big words" for these caption extras ("" for the default look). */
export const lookSummaryIn = (look: ReturnType<typeof lookFromConfiguration>, words: EditorWords) =>
  lookParts(look).map((part) => words.summary[part]).join(" · ");

/** "Smart reframe · Focus captions · Bottom · Hook · Music" — enough to tell variants apart. */
export function describeEdit(edit: Described, words: EditorWords) {
  const w = words.summary;
  const audio = audioSummaryIn(audioFromConfiguration(edit.configuration), words);
  const visualCount = visualsFromConfiguration(edit.configuration).length;
  const visuals = visualCount ? w.visuals(visualCount) : null;
  const tightened = cutsFromConfiguration(edit.configuration).length ? ` · ${w.tightened}` : "";
  const censored = censorFromConfiguration(edit.configuration).words.length ? ` · ${w.censored}` : "";
  const fixed = correctionsFromConfiguration(edit.configuration).trackId ? ` · ${w.wordsFixed}` : "";
  const teased = teaserFromConfiguration(edit.configuration) ? ` · ${w.teaser}` : "";
  const look = edit.captions_enabled ? lookSummaryIn(lookFromConfiguration(edit.configuration), words) : "";
  const effectCount = effectsFromConfiguration(edit.configuration).length;
  const effects = effectCount ? ` · ${w.effects(effectCount)}` : "";
  return `${layoutName(edit.layout, words)} · ${captionSummary(edit, words)}${audio ? ` · ${audio}` : ""}${visuals ? ` · ${visuals}` : ""}${look ? ` · ${look}` : ""}${tightened}${censored}${fixed}${teased}${effects}`;
}

const round3 = (value: number | null | undefined) => (value == null ? null : Math.round(value * 1000) / 1000);
const round1 = (value: number | null | undefined) => (value == null ? null : Math.round(value * 10) / 10);
/** The server's hook text normalization: whitespace (and line breaks) collapse. */
export const normalizeHookText = (text: string) => text.split(/\s+/).filter(Boolean).join(" ");

/** Whether an existing edit was made with exactly these settings, normalized like the
 * server's fingerprint (focal points to 0.1 %). */
/** The parts of a brand section that change the picture (the server drops unreadable colours). */
function brandKey(value: unknown): string {
  const brand = value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  if (!brand) return "";
  return JSON.stringify([brand.name, brand.logo ?? null, brand.end_card ?? null]);
}

export function sameSettings(edit: ClipEdit, request: EditRequest) {
  return (
    edit.layout === request.layout &&
    edit.captions_enabled === request.captions_enabled &&
    (!request.captions_enabled ||
      (edit.caption_style === request.caption_style && edit.caption_position === request.caption_position)) &&
    (request.layout !== "smart_reframe" || edit.reframe_analysis_id === request.reframe_analysis_id) &&
    ((request.layout !== "split" && request.layout !== "facecam") ||
      regionsKey(regionsFromConfiguration(edit.configuration)) === regionsKey(request.regions)) &&
    (request.layout !== "manual_crop" ||
      (round3(edit.focus_x) === round3(request.focus_x) && round3(edit.focus_y) === round3(request.focus_y))) &&
    (!request.captions_enabled ||
      ((edit.caption_timing ?? undefined) === request.caption_timing &&
        (edit.caption_track_id ?? undefined) === request.caption_track_id)) &&
    edit.hook_enabled === !!request.hook_enabled &&
    (!request.hook_enabled ||
      (edit.hook_text === normalizeHookText(request.hook_text ?? "") &&
        edit.hook_style === request.hook_style &&
        edit.hook_position === request.hook_position &&
        round1(edit.hook_duration_seconds) === round1(request.hook_duration_seconds))) &&
    sameAudio(audioFromConfiguration(edit.configuration), normalizeAudio(request.audio)) &&
    visualsKey(visualsFromConfiguration(edit.configuration)) === visualsKey(request.visuals?.elements) &&
    brandKey(edit.configuration.brand) === brandKey(request.brand) &&
    cutsKey(cutsFromConfiguration(edit.configuration)) === cutsKey(request.cuts?.removed ?? []) &&
    censorKey(censorFromConfiguration(edit.configuration)) ===
      censorKey(censorFromConfiguration(request.censor ? { censor: request.censor } : null)) &&
    effectsKey(effectsFromConfiguration(edit.configuration)) ===
      effectsKey(effectsFromConfiguration(request.effects ? { effects: request.effects } : null)) &&
    correctionsKey(correctionsFromConfiguration(edit.configuration)) ===
      correctionsKey(correctionsFromConfiguration(request.corrections ? { corrections: request.corrections } : null)) &&
    lookKey(lookFromConfiguration(edit.configuration)) ===
      lookKey(lookFromConfiguration(request.caption_look ? { caption_look: request.caption_look } : null)) &&
    handleKey(handleFromConfiguration(edit.configuration)) === handleKey(handleFromConfiguration(request.handle ? { handle: request.handle } : null)) &&
    teaserKey(teaserFromConfiguration(edit.configuration)) === teaserKey(teaserFromConfiguration(request.teaser ? { teaser: request.teaser } : null))
  );
}

/** "Focus captions · Bottom · Hook", "Punch captions (phrase timed) · Top" or "No captions".
 * Phrase-timed dynamic captions say so: they are never presented as word-synced. */
export function captionSummary(
  edit: Pick<ClipEdit, "captions_enabled" | "caption_style" | "caption_position"> &
    Partial<Pick<ClipEdit, "caption_timing" | "hook_enabled">>,
  words: EditorWords,
) {
  const w = words.summary;
  // Caption style names are names (as the server's presets label them); the rest is worded.
  const captions =
    edit.captions_enabled && edit.caption_style && edit.caption_position
      ? `${w.captions(styleLabel(edit.caption_style))}${edit.caption_timing === "phrase_fallback" ? w.phraseTimed : ""} · ${words.positions[edit.caption_position] ?? edit.caption_position}`
      : w.noCaptions;
  return edit.hook_enabled ? `${captions} · ${w.hook}` : captions;
}

/** Why a render failed, as a kind the editor words; infrastructure details stay server-side. */
export type EditErrorKind =
  | "unavailable"
  | "transcript"
  | "sourceUnreadable"
  | "timeout"
  | "storage"
  | "wordsUnusable"
  | "framingUnusable"
  | "queue"
  | "audioMissing"
  | "audioMix"
  | "audioClipped"
  | "other";
export function editErrorKind(edit: Pick<ClipEdit, "error_code">): EditErrorKind {
  switch (edit.error_code) {
    case "ffmpeg_missing":
    case "captions_unavailable":
    case "caption_font_unavailable":
      return "unavailable";
    case "transcript_unavailable":
      return "transcript";
    case "clip_missing":
    case "clip_not_ready":
    case "source_missing":
    case "source_unreadable":
      return "sourceUnreadable";
    case "render_timeout":
    case "time_limit":
      return "timeout";
    case "storage_failure":
    case "artifact_missing":
      return "storage";
    case "caption_track_unavailable":
    case "caption_track_invalid":
      return "wordsUnusable";
    case "reframe_unavailable":
    case "invalid_path":
      return "framingUnusable";
    case "queue_unavailable":
      return "queue";
    case "audio_asset_unavailable":
      return "audioMissing";
    case "audio_mix_failed":
    case "loudness_failed":
      return "audioMix";
    case "audio_clipped":
      return "audioClipped";
    default:
      return "other";
  }
}

export const editorHref = (projectId: string, clipId: string) => `/projects/${projectId}/clips/${clipId}`;
/** The start of making a Short from a clip: Auto Edit (recommended) or starting manually. */
export const createHref = (projectId: string, clipId: string) => `/projects/${projectId}/clips/${clipId}/create`;

const base = (projectId: string, videoId: string, clipId: string) =>
  `/projects/${projectId}/videos/${videoId}/clips/${clipId}/edits`;

export const createEdit = (projectId: string, videoId: string, clipId: string, body: EditRequest) =>
  postJson<ClipEdit>(base(projectId, videoId, clipId), body);

export const listEdits = (projectId: string, videoId: string, clipId: string) =>
  apiFetch<ClipEditPage>(`${base(projectId, videoId, clipId)}?limit=50`);

export const getEdit = (projectId: string, videoId: string, clipId: string, editId: string) =>
  apiFetch<ClipEdit>(`${base(projectId, videoId, clipId)}/${editId}`);

export const retryEdit = (projectId: string, videoId: string, clipId: string, editId: string) =>
  postJson<ClipEdit>(`${base(projectId, videoId, clipId)}/${editId}/retry`, undefined);

/** Owner-only, Range-capable stream of the edited short (session cookie, same-site). */
export const editContentUrl = (editId: string) => `${API_URL}/edits/${editId}/content`;
export const editDownloadUrl = (editId: string) => `${API_URL}/edits/${editId}/download`;
