"use client";

import {
  ArrowLeft,
  Captions,
  CheckCircle2,
  Clapperboard,
  Crop,
  Download,
  Eye,
  History,
  ImageIcon,
  Music,
  Palette,
  Plus,
  Keyboard,
  Redo2,
  RotateCcw,
  Undo2,
  ScanFace,
  Scissors,
  Smartphone,
  Sparkles,
  Type,
  Wand2,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { AudioPanel } from "@/components/app/editor/audio-panel";
import { CaptionTimingPanel, HookPanel, PresetCards, SafeAreaToggle } from "@/components/app/editor/caption-controls";
import { CaptionLayer, ShortTimeContext, type HookPreview, type ShortTimeMap } from "@/components/app/editor/caption-layer";
import { CensorPanel } from "@/components/app/editor/censor-panel";
import { TightenPanel, type TightenState } from "@/components/app/editor/tighten-panel";
import { ShortcutsSheet } from "@/components/app/editor/shortcuts-sheet";
import { RENDER_STARTED_EVENT } from "@/lib/render-bar";
import { CompareToggle, OriginalLayer } from "@/components/app/editor/original-layer";
import { editorShortcut, type KeyTarget, type ShortcutAction } from "@/lib/editor-shortcuts";
import { canRedo, canUndo, recordChange, redo, startHistory, undo, type History as EditHistory } from "@/lib/edit-history";
import { CaptionSwitch, LayoutPicker, PositionPicker } from "@/components/app/editor/controls";
import { FacecamPreview, NineBySixteenFrame, PreviewStage, ReframedPreview, type Framing } from "@/components/app/editor/preview-stage";
import { FacecamBoxes } from "@/components/app/editor/facecam-boxes";
import { defaultRegions, isFacecamLayout, refit, regionsProblem, type Regions } from "@/lib/facecam";
import { SmartReframePanel, type FramingMode } from "@/components/app/editor/smart-reframe";
import { HookIdeas } from "@/components/app/editor/hook-ideas";
import { PublishToYouTube } from "@/components/app/editor/publish-dialog";
import { VersionList } from "@/components/app/editor/versions";
import { EditorTimeline, VideoTrack } from "@/components/app/editor/timeline/timeline";
import { setMediaTime } from "@/lib/use-audio-preview";
import { CaptionsTrack, EffectsTrack, MusicTrack, OpeningTrack, SoundTrack, VisualsTrack, type ItemEdit } from "@/components/app/editor/timeline/tracks";
import { EffectsPanel } from "@/components/app/editor/effects-panel";
import { CorrectionsPanel } from "@/components/app/editor/corrections-panel";
import { CaptionLookPanel } from "@/components/app/editor/caption-look-panel";
import { HandleLayer, HandleTagPanel } from "@/components/app/editor/handle-tag";
import { TeaserPanel } from "@/components/app/editor/teaser-panel";
import { teaserCues, teaserProblem, teaserRequest, teaserSeconds, type Teaser } from "@/lib/teaser";
import { handleInvalid, handleRequest, NO_HANDLE, type HandleState } from "@/lib/handle";
import { DEFAULT_LOOK, hidePunctuation, lookRequest, lookSummary, SIZE_SCALE, type LookState } from "@/lib/caption-look";
import { correctCues, correctedWords, correctionsInvalid, correctionsRequest, NO_CORRECTIONS, type CorrectionsState } from "@/lib/corrections";
import { PlatformOverlay, PlatformPicker } from "@/components/app/editor/platform-overlay";
import { coveredBy, joinParts, PLATFORMS, textBand, type PlatformChoice } from "@/lib/platform-preview";
import { effectName, effectProblem, effectsInvalid, effectsRequest, effectsSummary, type EffectItem } from "@/lib/effects";
import { heardPeaks } from "@/components/app/editor/audio-timeline";
import {
  editableEdges,
  itemTooltip,
  musicEnd,
  RENDER_STATE,
  renderState,
  representativeTime,
  timelineItems,
  toolForItem,
  type TimelineItem,
} from "@/lib/timeline";
import { VisualsLayer } from "@/components/app/editor/visuals-layer";
import { VisualsPanel } from "@/components/app/editor/visuals-panel";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { buttonClasses } from "@/components/ui/button-styles";
import { InlineAlert } from "@/components/ui/inline-alert";
import { Spinner, WorkingState } from "@/components/ui/progress";
import { StatusPill } from "@/components/ui/status-pill";
import { Skeleton } from "@/components/ui/skeleton";
import { ToolTabs, toolPanelProps } from "@/components/ui/tool-tabs";
import { ApiError, errorMessage } from "@/lib/api";
import { audioContentUrl, getAudioUploadLimits, getWaveform, listAudio, type AudioAsset, type AudioUploadLimits } from "@/lib/audio";
import {
  DEFAULT_MUSIC,
  DEFAULT_SFX_GAIN_DB,
  MAX_SFX_CUES,
  audioSummary,
  normalizeAudio,
  type AudioRequest,
} from "@/lib/audio-mix";
import {
  TRACK_STAGES,
  getCaptionPreview,
  getCaptionWords,
  getCaptionStyles,
  getTimingOptions,
  getTrack,
  isTrackActive,
  retryWordTiming,
  startWordTiming,
  type CaptionStyles,
  type CaptionTiming,
  type CaptionTrack,
  type DynamicPreset,
  type HookPosition,
  type HookStyle,
  type PreviewCue,
} from "@/lib/captions";
import { autoEditHref, getPlan } from "@/lib/auto-edit";
import {
  cutsProblem,
  DEFAULT_PAUSE_SECONDS,
  formatSeconds,
  keptRanges,
  outputDuration,
  recognizePauses,
  skipRemoved,
  toOutput,
  toSource,
  type TimedWord,
} from "@/lib/cuts";
import { getCandidate } from "@/lib/clip-detection";
import { clipContentUrl, type GeneratedClip } from "@/lib/clips";
import {
  EDIT_STAGES,
  captionSummary,
  createEdit,
  describeEdit,
  editContentUrl,
  editDownloadUrl,
  editStageLabel,
  friendlyEditError,
  isEditActive,
  layoutLabel,
  listEdits,
  normalizeHookText,
  retryEdit,
  sameSettings,
  type CaptionPosition,
  type ClipEdit,
  type EditRequest,
  type PickableLayout,
  type EditOrigin,
} from "@/lib/edits";
import { DEFAULT_DRAFT, draftFromConfiguration, type EditorDraft } from "@/lib/edit-draft";
import { BrandLogoLayer } from "@/components/app/editor/brand-logo-layer";
import { BrandPanel, OriginChips } from "@/components/app/editor/brand-strip";
import type { LogoCorner, LogoSize } from "@/lib/brand-rules";
import { settingsFromEditor } from "@/lib/template-rules";
import { TOOLS, toolFromParam, toolMarks, type ToolKey } from "@/lib/editor-tools";
import { formatDuration } from "@/lib/format";
import { loadProjectClip } from "@/lib/project-clip";
import { isProjectId, type Project } from "@/lib/projects";
import {
  ANALYSIS_STAGES,
  getAnalysis,
  getCropPath,
  getCurrentAnalysis,
  isAnalysisActive,
  retryAnalysis,
  startAnalysis,
  type CropPath,
  type ReframeAnalysis,
} from "@/lib/reframe";
import { mergeJobs, newer } from "@/lib/status-sync";
import { useApi } from "@/lib/use-api";
import { usePolling } from "@/lib/use-polling";
import { useAudioPreview, type PreviewPlan } from "@/lib/use-audio-preview";
import { useCensorPreview } from "@/lib/use-censor-preview";
import {
  censoredWords,
  censorRanges,
  censorRequest,
  maskCues,
  NO_CENSOR,
  type CensorState,
  type SpokenWord,
} from "@/lib/censor";
import { getYouTubeStatus } from "@/lib/publishing";
import { getVisualLayout } from "@/lib/broll";
import {
  elementProblems,
  MIN_ELEMENT_SECONDS,
  elementRequest,
  overlapProblems,
  visualsSummary,
  type VisualElementDraft,
  type VisualLayout,
} from "@/lib/visual-elements";
import { listVisuals, type VisualAsset } from "@/lib/visuals";

const TOOL_ICONS: Record<ToolKey, typeof Crop> = {
  style: Crop,
  tighten: Scissors,
  captions: Captions,
  opening: Type,
  visuals: ImageIcon,
  effects: Zap,
  sound: Music,
  brand: Palette,
};

/** Caption cues placed on the Short's timeline (Tighten); a cue that was cut away is dropped. */
function shortCues(cues: PreviewCue[], toShort: (t: number) => number): PreviewCue[] {
  return cues.flatMap((cue) => {
    const start = toShort(cue.start);
    const end = toShort(cue.end);
    if (end - start < 0.001) return [];
    return [
      {
        ...cue,
        start,
        end,
        lines: cue.lines.map((line) => line.map((word) => ({ ...word, start: toShort(word.start), end: toShort(word.end) }))),
      },
    ];
  });
}

/** Tighten state with a stored version's pauses recognised (unchanged when already known). */
/** Where a key was pressed: a text field keeps its typing; buttons, sliders, tabs, menus and
 * timeline items keep Space and the arrow keys. */
function keyTarget(target: EventTarget | null): KeyTarget {
  if (!(target instanceof HTMLElement)) return "page";
  if (target.isContentEditable || target instanceof HTMLTextAreaElement) return "text";
  if (target instanceof HTMLInputElement) {
    return ["range", "checkbox", "radio", "button", "submit", "color", "file"].includes(target.type) ? "control" : "text";
  }
  if (target instanceof HTMLSelectElement) return "control";
  // Panels and the stage can hold focus too (tabindex), but they are not controls.
  return target.closest("button, a[href], summary, [role=tab], [role=slider], [role=switch], [role=menuitem], [role=option], [role=radio]") ? "control" : "page";
}

/** Everything undo and redo restore: the settings and Tighten's own pause and split marks. */
type EditorSnapshot = { draft: EditorDraft; tighten: TightenState };

function withRecognizedPauses(state: TightenState, words: TimedWord[], clipSeconds: number): TightenState {
  if (state.pauseCuts.length || !state.cuts.length) return state;
  const found = recognizePauses(state.cuts, words, clipSeconds);
  return found ? { ...state, ...found } : state;
}

function Editor({ project, clip }: { project: Project; clip: GeneratedClip }) {
  const { setUser } = useAuth();
  const id = useId();
  const [layout, setLayout] = useState<PickableLayout>("blur_background");
  const [framingMode, setFramingMode] = useState<FramingMode>("auto");
  const [focus, setFocus] = useState({ x: 0.5, y: 0.5 });
  // undefined = still loading, null = never analyzed with the server's current configuration.
  const [analysis, setAnalysis] = useState<ReframeAnalysis | null | undefined>(undefined);
  const [cropPath, setCropPath] = useState<CropPath | null>(null);
  const [analysisBusy, setAnalysisBusy] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [captions, setCaptions] = useState(true);
  const [preset, setPreset] = useState<DynamicPreset>("focus");
  const [position, setPosition] = useState<CaptionPosition>("bottom");
  const [timing, setTiming] = useState<CaptionTiming>("aligned_word");
  const [spec, setSpec] = useState<CaptionStyles | null>(null);
  // undefined = still loading, null = never generated with the server's current configuration.
  const [track, setTrack] = useState<CaptionTrack | null | undefined>(undefined);
  const [phraseAvailable, setPhraseAvailable] = useState(false);
  const [trackBusy, setTrackBusy] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [cues, setCues] = useState<PreviewCue[] | null>(null);
  const [hookOn, setHookOn] = useState(false);
  const [hookText, setHookText] = useState("");
  const [hookStyle, setHookStyle] = useState<HookStyle>("headline");
  const [hookPosition, setHookPosition] = useState<HookPosition>("top");
  const [hookDuration, setHookDuration] = useState(2);
  const [showSafeArea, setShowSafeArea] = useState(false);
  // Before / after: the original clip over the preview, at the same moment.
  const [comparing, setComparing] = useState(false);
  // Platform preview: an app's buttons drawn over the preview (editor only, never rendered).
  const [platform, setPlatform] = useState<PlatformChoice>("off");
  const [audio, setAudio] = useState<AudioRequest>({ source_gain_db: 0, normalize: true, music: null, sfx: [] });
  // An audio section exists once the creator uses Audio, or when loaded settings had one.
  const [audioSection, setAudioSection] = useState(false);
  const [audioAssets, setAudioAssets] = useState<AudioAsset[] | null>(null);
  const [waveforms, setWaveforms] = useState<Record<string, number[]>>({});
  const [audioLimits, setAudioLimits] = useState<AudioUploadLimits | null>(null);
  const [visuals, setVisuals] = useState<VisualElementDraft[]>([]);
  const [effects, setEffects] = useState<EffectItem[]>([]);
  const [teaser, setTeaser] = useState<Teaser | null>(null);
  const [regions, setRegions] = useState<Regions | null>(null);
  // Tighten: parts of the clip left out (clip time), which came from pauses, and split marks.
  const [tighten, setTighten] = useState<TightenState>({ cuts: [], pauseCuts: [], splits: [], pauseSeconds: DEFAULT_PAUSE_SECONDS });
  const [words, setWords] = useState<TimedWord[] | null>(null);
  // The same words with their text and order (Censor picks from them).
  const [spoken, setSpoken] = useState<SpokenWord[] | null>(null);
  const [censor, setCensor] = useState<CensorState>(NO_CENSOR);
  const [corrections, setCorrections] = useState<CorrectionsState>(NO_CORRECTIONS);
  // Caption extras: the caption size, hidden punctuation and big words.
  const [captionLook, setCaptionLook] = useState<LookState>(DEFAULT_LOOK);
  const [handle, setHandle] = useState<HandleState>(NO_HANDLE);
  const wordsRef = useRef<TimedWord[] | null>(null);
  // V1.7: this Short's brand section (copied into the version) and where its settings came from.
  const [brand, setBrand] = useState<Record<string, unknown> | null>(null);
  const [origin, setOrigin] = useState<EditOrigin | null>(null);
  const [visualAssets, setVisualAssets] = useState<VisualAsset[] | null>(null);
  const [visualLayout, setVisualLayout] = useState<VisualLayout | null>(null);
  const [previewVideo, setPreviewVideo] = useState<HTMLVideoElement | null>(null);
  const [edits, setEdits] = useState<ClipEdit[] | null>(null);
  // How many versions the clip has (numbers them: the newest is the highest).
  const [editTotal, setEditTotal] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mode, setMode] = useState<"preview" | "rendered">("preview");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Whether this server can publish (the button appears only then).
  const { data: publishing } = useApi(getYouTubeStatus);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [justFinished, setJustFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // ---- loading settings: a stored version or Auto Edit plan opens with exactly its settings ----
  const search = useSearchParams();
  const planParam = search.get("plan");
  const editParam = search.get("edit");
  // Which tool group is open; links from an Auto Edit review open the one they name.
  const [tool, setTool] = useState<ToolKey>(() => toolFromParam(search.get("tool")));
  // What is selected on the timeline (an item id, or "captions"); the settings stay the source of truth.
  const [timelineSelected, setTimelineSelected] = useState<string | null>(null);
  const [timelineMessage, setTimelineMessage] = useState("");
  // Any change by the creator wins over settings that arrive later from the network.
  const touched = useRef(false);
  const hydrated = useRef(false);
  const [loadedFrom, setLoadedFrom] = useState<{ label: string; configuration: Record<string, unknown>; href?: string } | null>(null);
  const edit = useCallback(<T,>(set: (value: T) => void) => (value: T) => {
    touched.current = true;
    set(value);
  }, []);
  const applyDraft = useCallback((draft: EditorDraft) => {
    setLayout(draft.layout);
    setFramingMode(draft.framingMode);
    setFocus(draft.focus);
    setCaptions(draft.captions);
    setPreset(draft.preset);
    setPosition(draft.position);
    setTiming(draft.timing);
    setHookOn(draft.hookOn);
    if (draft.hookText !== null) setHookText(draft.hookText);
    setHookStyle(draft.hookStyle);
    setHookPosition(draft.hookPosition);
    setHookDuration(draft.hookDuration);
    setAudio(draft.audio);
    setAudioSection(draft.audioSection);
    setVisuals(draft.visuals);
    setBrand(draft.brand);
    // A stored version's cuts; the ones that are pauses are recognised once the words are known.
    const loaded = { cuts: draft.cuts, pauseCuts: [], splits: [], pauseSeconds: DEFAULT_PAUSE_SECONDS };
    setTighten(wordsRef.current ? withRecognizedPauses(loaded, wordsRef.current, clip.duration_seconds) : loaded);
    setCensor(draft.censor);
    setCorrections(draft.corrections);
    setCaptionLook(draft.look);
    setHandle(draft.handle);
    setTeaser(draft.teaser);
    setEffects(draft.effects);
    setRegions(draft.regions);
  }, [clip.duration_seconds]);
  const hydrate = useCallback(
    (configuration: Record<string, unknown> | null | undefined, label: string, href?: string, from?: EditOrigin | null) => {
      if (hydrated.current) return;
      hydrated.current = true;
      if (!configuration || touched.current) return; // never overwrite the creator's changes
      applyDraft(draftFromConfiguration(configuration, { analysisId: null, trackId: null }).draft);
      setOrigin(from ?? null);
      setLoadedFrom({ label, configuration, href });
    },
    [applyDraft],
  );
  function resetToDefaults() {
    touched.current = true;
    applyDraft({ ...DEFAULT_DRAFT, focus: { ...DEFAULT_DRAFT.focus }, audio: { ...DEFAULT_DRAFT.audio, sfx: [] }, visuals: [] });
    setLoadedFrom(null);
  }

  // Undo and redo: a history of the settings as a whole (the draft plus Tighten's own marks).
  // Settings that arrive from the network before the creator changes anything start it afresh;
  // quick changes (typing, dragging) merge into one step.
  const snapshot = useMemo<EditorSnapshot>(
    () => ({
      draft: {
        layout, framingMode, focus, captions, preset, position, timing, hookOn, hookText, hookStyle,
        hookPosition, hookDuration, audio, audioSection, visuals, brand, cuts: tighten.cuts, censor,
        effects, regions, corrections, look: captionLook, handle, teaser,
      },
      tighten,
    }),
    [layout, framingMode, focus, captions, preset, position, timing, hookOn, hookText, hookStyle, hookPosition, hookDuration, audio, audioSection, visuals, brand, tighten, censor, effects, regions, corrections, captionLook, handle, teaser],
  );
  const snapshotKey = useMemo(() => JSON.stringify(snapshot), [snapshot]);
  const [history, setHistory] = useState<EditHistory<EditorSnapshot> | null>(null);
  const [historyMessage, setHistoryMessage] = useState("");
  useEffect(() => {
    const fresh = !touched.current;
    const now = Date.now();
    setHistory((current) => (current === null || fresh ? startHistory(snapshot, snapshotKey) : recordChange(current, snapshot, snapshotKey, now)));
  }, [snapshot, snapshotKey]);
  const applySnapshot = useCallback(
    (value: EditorSnapshot) => {
      touched.current = true;
      applyDraft(value.draft);
      setTighten(value.tighten); // with its pause and split marks, exactly as it was
    },
    [applyDraft],
  );
  const stepHistory = useCallback(
    (direction: "undo" | "redo") => {
      if (!history || !(direction === "undo" ? canUndo(history) : canRedo(history))) return;
      const next = direction === "undo" ? undo(history) : redo(history);
      setHistory(next);
      applySnapshot(next.present.value);
      setHistoryMessage(direction === "undo" ? "Undone" : "Redone");
    },
    [history, applySnapshot],
  );

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) setUser(null);
      return errorMessage(err);
    },
    [setUser],
  );

  const stageRef = useRef<HTMLDivElement>(null);
  // Phones: a compact bar keeps the render action in reach while the settings' own footer is off screen.
  const footerRef = useRef<HTMLDivElement>(null);
  const [footerVisible, setFooterVisible] = useState(true);
  useEffect(() => {
    const node = footerRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // The version just started; read through a ref so polling does not restart on change.
  const pendingRef = useRef<string | null>(null);
  pendingRef.current = pendingId;

  const refresh = useCallback(
    () =>
      listEdits(project.id, clip.video_id, clip.id)
        .then((page) => {
          // Merge, never replace: a list fetched before a new render started must not drop it.
          setEdits((current) => mergeJobs(current, page.edits, EDIT_STAGES));
          setEditTotal(page.total);
          setLoadError(null);
          if (!hydrated.current && !planParam) {
            // The requested version, else the newest one: the editor continues where it was.
            // An unknown or deleted version falls back to the newest one.
            const target = (editParam ? page.edits.find((e) => e.id === editParam) : undefined) ?? page.edits[0];
            if (target) {
              // Named like the version list: "version 11" (the newest has the highest number).
              const number = page.total - page.offset - page.edits.indexOf(target);
              hydrate(target.configuration, `version ${number}`, undefined, target.origin ?? null);
              if (target.id === editParam && target.status === "ready") {
                setSelectedId(target.id);
                setMode("rendered");
              } else if (target.id === editParam && isEditActive(target.status)) {
                setPendingId(target.id);
              }
            } else {
              hydrated.current = true;
            }
          }
          // When the version just started becomes ready, put the real output on the stage.
          const finished = page.edits.find((e) => e.id === pendingRef.current && e.status === "ready");
          if (finished) {
            setSelectedId(finished.id);
            setMode("rendered");
            setJustFinished(true);
            setPendingId(null);
            stageRef.current?.scrollIntoView({ block: "nearest" });
          }
        })
        .catch((err: unknown) => setLoadError(handleError(err))),
    [project.id, clip.video_id, clip.id, handleError, hydrate, planParam, editParam],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // "Edit choices" from Auto Edit: the plan's settings, not yet rendered.
  useEffect(() => {
    if (!planParam || hydrated.current) return;
    let cancelled = false;
    getPlan(project.id, clip.video_id, clip.id, planParam)
      .then((plan) => {
        if (!cancelled) {
          const template = plan.explanations?.template;
          hydrate(
            plan.configuration,
            `Auto Edit draft · ${plan.recipe_label}`,
            autoEditHref(project.id, clip.id),
            template
              ? { template: { id: template.id, name: template.name, version: template.version }, ...(template.brand ? { brand: { name: template.brand } } : {}) }
              : null,
          );
        }
      })
      .catch(() => {
        hydrated.current = true; // a missing plan leaves the editor as it is
      });
    return () => {
      cancelled = true;
    };
  }, [planParam, project.id, clip.video_id, clip.id, hydrate]);

  // ---- audio: the project's music and effects, their waveforms, the upload limits ---------
  const loadWaveform = useCallback(
    (asset: AudioAsset) =>
      getWaveform(project.id, asset.id)
        .then((wave) => setWaveforms((current) => ({ ...current, [asset.id]: wave.peaks })))
        .catch(() => {}), // the waveform is a navigation aid; the asset stays usable without it
    [project.id],
  );
  useEffect(() => {
    let cancelled = false;
    listAudio(project.id)
      .then((assets) => {
        if (cancelled) return;
        setAudioAssets(assets);
        assets.forEach((asset) => void loadWaveform(asset));
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setAudioAssets([]);
          setActionError(handleError(err));
        }
      });
    getAudioUploadLimits()
      .then((limits) => !cancelled && setAudioLimits(limits))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [project.id, loadWaveform, handleError]);

  // ---- visuals: the project's images and B-roll videos, and where insets sit ---------------
  useEffect(() => {
    let cancelled = false;
    listVisuals(project.id)
      .then((assets) => !cancelled && setVisualAssets(assets))
      .catch(() => !cancelled && setVisualAssets([]));
    getVisualLayout()
      .then((layout) => !cancelled && setVisualLayout(layout))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [project.id]);
  const visualAssetMap = useMemo(() => new Map((visualAssets ?? []).map((a) => [a.id, a])), [visualAssets]);
  function visualUploaded(asset: VisualAsset) {
    setVisualAssets((current) => [asset, ...(current ?? []).filter((a) => a.id !== asset.id)]);
  }

  function audioUploaded(asset: AudioAsset) {
    touched.current = true;
    setAudioSection(true);
    setAudioAssets((current) => [asset, ...(current ?? []).filter((a) => a.id !== asset.id)]);
    void loadWaveform(asset);
    setAudio((current) => {
      if (asset.kind === "music") {
        // A newly uploaded track becomes the music (levels and ducking are kept).
        const keep = current.music ? { gain_db: current.music.gain_db, ducking: current.music.ducking } : {};
        return { ...current, music: { asset_id: asset.id, ...DEFAULT_MUSIC, ...keep } };
      }
      if (current.sfx.length >= MAX_SFX_CUES) return current;
      // On the Short's timeline (Tighten): the playhead and the length without the cut parts.
      const playing = previewVideo?.currentTime ?? 0;
      const removed = tighten.cuts;
      const end = removed.length ? outputDuration(removed, clip.duration_seconds) : clip.duration_seconds;
      const at = Math.round(Math.min(end, removed.length ? toOutput(removed, playing) : playing) * 10) / 10;
      return { ...current, sfx: [...current.sfx, { asset_id: asset.id, at_seconds: at, gain_db: DEFAULT_SFX_GAIN_DB }] };
    });
  }

  // ---- dynamic captions: the renderer's spec, word timing, the hook suggestion -------------
  useEffect(() => {
    let cancelled = false;
    getCaptionStyles()
      .then((styles) => {
        if (!cancelled) setSpec(styles);
      })
      .catch((err: unknown) => {
        if (!cancelled) setActionError(handleError(err));
      });
    getTimingOptions(project.id, clip.video_id, clip.id)
      .then((options) => {
        if (cancelled) return;
        setTrack(options.track);
        setPhraseAvailable(options.phrase_timing_available);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setTrack(null);
        setTrackError(handleError(err));
      });
    // Suggest the candidate's own hook (or title) when it fits; never call another model.
    getCandidate(project.id, clip.video_id, clip.run_id, clip.candidate_id)
      .then((candidate) => {
        if (cancelled) return;
        const suggestion = [candidate.hook, candidate.title, clip.title]
          .map((t) => normalizeHookText(t ?? ""))
          .find((t) => t && [...t].length <= 60);
        if (suggestion) setHookText((current) => current || suggestion);
      })
      .catch(() => {
        if (!cancelled && [...clip.title].length <= 60) setHookText((current) => current || clip.title);
      });
    return () => {
      cancelled = true;
    };
  }, [project.id, clip.video_id, clip.id, clip.run_id, clip.candidate_id, clip.title, handleError]);

  const trackId = track?.id ?? null;
  const trackReady = track?.status === "completed";
  const trackRunning = !!track && isTrackActive(track.status) && !track.is_stale;
  const acceptTrack = useCallback(
    (next: CaptionTrack) => setTrack((current) => newer(current, next, TRACK_STAGES)),
    [],
  );
  usePolling(
    trackRunning && trackId !== null,
    async () => {
      if (!trackId) return;
      try {
        acceptTrack(await getTrack(project.id, clip.video_id, clip.id, trackId));
      } catch (err) {
        setTrackError(handleError(err));
      }
    },
    trackId,
  );

  async function generateWordSync(retrying: boolean) {
    if (trackBusy) return;
    setTrackBusy(true);
    setTrackError(null);
    try {
      const next =
        retrying && track
          ? await retryWordTiming(project.id, clip.video_id, clip.id, track.id)
          : await startWordTiming(project.id, clip.video_id, clip.id);
      acceptTrack(next);
      edit(setTiming)("aligned_word");
    } catch (err) {
      setTrackError(handleError(err));
    } finally {
      setTrackBusy(false);
    }
  }

  // The preview shows the renderer's own cues (lines, word timing) for these settings.
  const previewReady = captions && (timing === "phrase_fallback" ? phraseAvailable : trackReady);
  // Caption extras for these captions: big words only with word-synced captions of their track.
  const lookSection = useMemo(
    () => lookRequest(captionLook, timing === "aligned_word" && trackReady ? trackId : null),
    [captionLook, timing, trackReady, trackId],
  );
  const lookSize = lookSection?.size ?? "medium";
  const lookHide = lookSection?.hide_punctuation ?? false;
  const lookBig = (lookSection?.big_words ?? []).join(",");
  useEffect(() => {
    if (!previewReady) return;
    let cancelled = false;
    getCaptionPreview(project.id, clip.video_id, clip.id, {
      style: preset,
      position,
      timing,
      trackId: timing === "aligned_word" ? trackId : null,
      size: lookSize,
      hidePunctuation: lookHide,
      bigWords: lookBig ? lookBig.split(",").map(Number) : [],
    })
      .then((preview) => {
        if (!cancelled) setCues(preview?.cues ?? null);
      })
      .catch(() => {
        if (!cancelled) setCues(null);
      });
    return () => {
      cancelled = true;
    };
  }, [previewReady, project.id, clip.video_id, clip.id, preset, position, timing, trackId, lookSize, lookHide, lookBig]);

  // Tighten finds pauses from the clip's real word timing (the same track word-synced captions use).
  useEffect(() => {
    if (!trackReady || !trackId) return;
    let cancelled = false;
    getCaptionWords(project.id, clip.video_id, clip.id, trackId)
      .then((result) => {
        if (cancelled) return;
        setWords(result.words);
        setSpoken(result.words);
        wordsRef.current = result.words;
        // A reopened version stores only its ranges: recognise its pauses, so the panel offers
        // "Put the pauses back" instead of listing every pause as a cut made by hand.
        setTighten((current) => withRecognizedPauses(current, result.words, clip.duration_seconds));
      })
      .catch(() => {
        if (!cancelled) {
          setWords(null);
          setSpoken(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [trackReady, trackId, project.id, clip.video_id, clip.id, clip.duration_seconds]);

  // Poll only while some version is really rendering; stop when all are settled.
  const anyActive = !!edits?.some((e) => isEditActive(e.status) && !e.is_stale);
  usePolling(anyActive, refresh);

  // ---- smart framing analysis -------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    getCurrentAnalysis(project.id, clip.video_id, clip.id)
      .then((current) => {
        if (!cancelled) setAnalysis(current);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setAnalysis(null);
        setAnalysisError(handleError(err));
      });
    return () => {
      cancelled = true;
    };
  }, [project.id, clip.video_id, clip.id, handleError]);

  // Poll only while the analysis is really running.
  const analysisId = analysis?.id ?? null;
  const analysisRunning = !!analysis && isAnalysisActive(analysis.status) && !analysis.is_stale;
  const acceptAnalysis = useCallback(
    (next: ReframeAnalysis) => setAnalysis((current) => newer(current, next, ANALYSIS_STAGES)),
    [],
  );
  usePolling(
    analysisRunning && analysisId !== null,
    async () => {
      if (!analysisId) return;
      try {
        acceptAnalysis(await getAnalysis(project.id, clip.video_id, clip.id, analysisId));
      } catch (err) {
        setAnalysisError(handleError(err));
      }
    },
    analysisId,
  );

  // The crop path drives the live preview once the analysis has completed.
  const analysisDone = analysis?.status === "completed";
  useEffect(() => {
    if (!analysisDone || !analysisId) return;
    let cancelled = false;
    getCropPath(project.id, clip.video_id, clip.id, analysisId)
      .then((path) => {
        if (!cancelled) setCropPath(path);
      })
      .catch(() => {
        if (!cancelled) setCropPath(null); // the preview stays centered; rendering is unaffected
      });
    return () => {
      cancelled = true;
    };
  }, [analysisDone, analysisId, project.id, clip.video_id, clip.id]);

  async function analyze(retrying: boolean) {
    if (analysisBusy) return;
    setAnalysisBusy(true);
    setAnalysisError(null);
    try {
      const next =
        retrying && analysis
          ? await retryAnalysis(project.id, clip.video_id, clip.id, analysis.id)
          : await startAnalysis(project.id, clip.video_id, clip.id);
      setCropPath(null);
      acceptAnalysis(next);
    } catch (err) {
      setAnalysisError(handleError(err));
    } finally {
      setAnalysisBusy(false);
    }
  }

  const smart = layout === "smart_reframe";
  // Facecam layouts: two boxes on the source frame (their shapes depend on the source's size).
  const facecamLayout = isFacecamLayout(layout) ? layout : null;
  const manual = smart && framingMode === "manual";
  const sourceWidth = clip.width ?? cropPath?.source_width ?? analysis?.source_width ?? null;
  const sourceHeight = clip.height ?? cropPath?.source_height ?? analysis?.source_height ?? null;
  const regionsInvalid =
    !!facecamLayout && (!regions || !sourceWidth || !sourceHeight || regionsProblem(facecamLayout, regions, sourceWidth, sourceHeight) !== null);
  const chooseLayout = (next: PickableLayout) => {
    edit(setLayout)(next);
    if (isFacecamLayout(next) && sourceWidth && sourceHeight)
      setRegions((current) => (current ? refit(next, current, sourceWidth, sourceHeight) : defaultRegions(next, sourceWidth, sourceHeight)));
  };
  const pathKeyframes = analysisDone && cropPath?.analysis_id === analysisId ? cropPath.keyframes : null;
  const framing: Framing = useMemo(
    () =>
      manual
        ? { kind: "focus", x: focus.x, y: focus.y }
        : pathKeyframes
          ? { kind: "path", keyframes: pathKeyframes }
          : { kind: "center" },
    [manual, focus, pathKeyframes],
  );
  // Tighten: the Short's own timeline (what is kept, back to back). Everything placed on the
  // timeline — the hook, visuals, sounds — uses it; captions come from the clip's words.
  const clipSeconds = clip.duration_seconds;
  // Hook clip: a teaser plays first. Its clip moment may also play later, so the preview tracks
  // which part is playing (`playingTeaser`) and every seek goes through `timeMap.seek`.
  const playingTeaser = useRef(false);
  const { cuts, kept, shortSeconds, timeMap, cutsInvalid, place } = useMemo(() => {
    const removed = tighten.cuts;
    const base = removed.length ? outputDuration(removed, clipSeconds) : clipSeconds;
    const mainToShort = (t: number) => (removed.length ? toOutput(removed, t) : t);
    const mainToClip = (s: number) => (removed.length ? toSource(removed, clipSeconds, s) : s);
    const shift = teaserSeconds(teaser);
    let map: ShortTimeMap | null = null;
    if (teaser) {
      map = {
        toShort: (t: number) =>
          playingTeaser.current && t >= teaser.start - 0.05 && t <= teaser.end + 0.05
            ? Math.min(shift, Math.max(0, t - teaser.start))
            : shift + mainToShort(t),
        toClip: (s: number) => (s < shift ? teaser.start + s : mainToClip(s - shift)),
        seek: (video: HTMLMediaElement, s: number) => {
          playingTeaser.current = s < shift;
          setMediaTime(video, s < shift ? teaser.start + s : mainToClip(s - shift));
        },
        seconds: shift + base,
      };
    } else if (removed.length) {
      map = { toShort: mainToShort, toClip: mainToClip, seconds: base };
    }
    return {
      cuts: removed,
      kept: keptRanges(removed, clipSeconds),
      shortSeconds: shift + base,
      timeMap: map,
      cutsInvalid: cutsProblem(removed, clipSeconds) !== null,
      // Clip time → Short time for drawing (the clip's own place, after any teaser): pure.
      place: (t: number) => shift + mainToShort(t),
    };
  }, [tighten.cuts, clipSeconds, teaser]);
  // The preview plays only what is kept: a removed part is skipped, and playback stops at the end.
  useEffect(() => {
    const video = previewVideo;
    if (!video || (!cuts.length && !teaser) || mode !== "preview") return;
    if (!kept.length) return;
    const lastEnd = kept[kept.length - 1][1];
    let frame = 0;
    const check = () => {
      const t = video.currentTime;
      if (teaser && playingTeaser.current) {
        // The teaser plays first; at its end the clip starts from its first kept moment.
        if (t >= teaser.end - 0.02 || t < teaser.start - 0.1) {
          playingTeaser.current = false;
          setMediaTime(video, kept[0][0]);
        }
        return;
      }
      if (t >= lastEnd - 0.02 && lastEnd < clipSeconds - 0.02) {
        if (!video.paused) video.pause();
        if (Math.abs(t - lastEnd) > 0.03) setMediaTime(video, lastEnd);
        return;
      }
      const next = skipRemoved(cuts, t);
      if (next !== t) setMediaTime(video, Math.min(next, clipSeconds));
    };
    const loop = () => {
      check();
      frame = requestAnimationFrame(loop);
    };
    const onPlay = () => {
      cancelAnimationFrame(frame);
      if (!playingTeaser.current && video.currentTime >= lastEnd - 0.05) {
        // From the end, play again from the start of the Short (the teaser, if there is one).
        playingTeaser.current = !!teaser;
        setMediaTime(video, teaser ? teaser.start : kept[0][0]);
      }
      frame = requestAnimationFrame(loop);
    };
    const onPause = () => cancelAnimationFrame(frame);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("seeked", check);
    if (!video.paused) onPlay();
    else check();
    return () => {
      cancelAnimationFrame(frame);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("seeked", check);
    };
  }, [previewVideo, cuts, kept, mode, clipSeconds, teaser]);
  // A new teaser starts the preview at the beginning of the Short, where it plays.
  useEffect(() => {
    if (!previewVideo || !teaser || mode !== "preview") return;
    playingTeaser.current = true;
    setMediaTime(previewVideo, teaser.start);
  }, [previewVideo, teaser, mode]);
  const nowOnShort = () => {
    const t = previewVideo?.currentTime ?? 0;
    return timeMap ? timeMap.toShort(t) : t;
  };
  /** Moves the preview to a moment of the Short (through the teaser when there is one). */
  const seekShort = (t: number) => {
    if (!previewVideo) return;
    if (timeMap?.seek) timeMap.seek(previewVideo, t);
    else setMediaTime(previewVideo, timeMap ? timeMap.toClip(t) : t);
  };

  // Automatic framing can render only from a completed analysis of this clip.
  const awaitingAnalysis = smart && !manual && !analysisDone;

  // The audio section is sent only once the creator uses Audio (or loaded settings had one), so
  // a creator who never opens Audio gets exactly the earlier render.
  const audioActive = audioSection || !!audio.music || audio.sfx.length > 0 || audio.source_gain_db !== 0;
  const audioRequest = useMemo(() => (audioActive ? normalizeAudio(audio) : null), [audioActive, audio]);
  // Visuals are sent only when there are some, so an edit without them keeps its old settings.
  const visualsRequest = useMemo(
    () => (visuals.length ? { elements: visuals.map((e) => elementRequest(e, visualAssetMap.get(e.asset_id))) } : null),
    [visuals, visualAssetMap],
  );
  const visualsInvalid = useMemo(
    () =>
      overlapProblems(visuals).size > 0 ||
      visuals.some((e) => elementProblems(e, visualAssetMap.get(e.asset_id), shortSeconds).length > 0),
    [visuals, visualAssetMap, shortSeconds],
  );
  // Censor: the censored words of the current word timing (masked in the preview, bleeped there).
  const censorSection = useMemo(() => censorRequest(censor), [censor]);
  const censorShown = useMemo(() => censoredWords(censor, spoken, trackId), [censor, spoken, trackId]);
  const censorAudio = useMemo(() => censorRanges(censorShown, clipSeconds), [censorShown, clipSeconds]);
  // Corrections: the creator's text for misheard words (captions only), applied before masking.
  const correctionsSection = useMemo(() => correctionsRequest(corrections), [corrections]);
  const correctionsBad = correctionsInvalid(corrections);
  const handleSection = useMemo(() => handleRequest(handle), [handle]);
  const fixedWords = useMemo(() => correctedWords(corrections, spoken, trackId), [corrections, spoken, trackId]);
  const shownCues = useMemo(() => {
    if (!cues) return cues;
    const fixed = fixedWords.length ? correctCues(cues, fixedWords) : cues;
    // A censored word that was also fixed is masked in its fixed spelling, as in the render.
    const spelled = new Map(fixedWords.map((w) => [w.i, w.replacement]));
    const masked = censorShown.length ? maskCues(fixed, censorShown.map((w) => ({ ...w, text: spelled.get(w.i) ?? w.text }))) : fixed;
    // The server already hid punctuation; fixed words may bring their own, which the render hides too.
    return lookHide && fixedWords.length ? hidePunctuation(masked) : masked;
  }, [cues, censorShown, fixedWords, lookHide]);
  useCensorPreview(mode === "preview" ? previewVideo : null, censorAudio, censor.sound);
  // Effects: zooms, flashes and shakes on the Short's timeline (sent only when there are some).
  const effectsSection = useMemo(() => effectsRequest(effects), [effects]);
  const effectsBad = useMemo(() => effectsInvalid(effects, shortSeconds), [effects, shortSeconds]);
  const previewEffects = useMemo(() => ({ items: effects, toShort: timeMap?.toShort }), [effects, timeMap]);
  const request: EditRequest = useMemo(
    () => ({
      aspect_ratio: "9:16",
      layout: manual ? "manual_crop" : layout,
      captions_enabled: captions,
      ...(captions
        ? {
            caption_style: preset,
            caption_position: position,
            caption_timing: timing,
            ...(timing === "aligned_word" && trackReady && trackId ? { caption_track_id: trackId } : {}),
          }
        : {}),
      ...(smart && !manual && analysisDone && analysisId ? { reframe_analysis_id: analysisId } : {}),
      ...(manual ? { focus_x: focus.x, focus_y: focus.y } : {}),
      ...(facecamLayout && regions ? { regions } : {}),
      ...(hookOn
        ? {
            hook_enabled: true,
            hook_text: normalizeHookText(hookText),
            hook_style: hookStyle,
            hook_position: hookPosition,
            hook_duration_seconds: hookDuration,
          }
        : {}),
      ...(audioRequest ? { audio: audioRequest } : {}),
      ...(visualsRequest ? { visuals: visualsRequest } : {}),
      ...(brand ? { brand } : {}),
      ...(cuts.length ? { cuts: { removed: cuts } } : {}),
      ...(censorSection ? { censor: censorSection } : {}),
      ...(effectsSection ? { effects: effectsSection } : {}),
      ...(correctionsSection ? { corrections: correctionsSection } : {}),
      ...(captions && lookSection ? { caption_look: lookSection } : {}),
      ...(handleSection ? { handle: handleSection } : {}),
      ...(teaser ? { teaser: teaserRequest(teaser)! } : {}),
      ...(origin?.template ? { origin_template_id: origin.template.id } : {}),
    }),
    [layout, manual, smart, captions, preset, position, timing, trackReady, trackId, analysisDone, analysisId, focus, hookOn, hookText, hookStyle, hookPosition, hookDuration, audioRequest, visualsRequest, brand, cuts, censorSection, effectsSection, correctionsSection, lookSection, handleSection, teaser, facecamLayout, regions, origin],
  );
  // An approximate audio preview with the video as its clock (the render is authoritative).
  const previewPlan: PreviewPlan | null = useMemo(() => {
    if (!audioActive) return null;
    const music = audio.music ? audioAssets?.find((a) => a.id === audio.music!.asset_id) : undefined;
    return {
      duration: shortSeconds,
      sourceGainDb: audio.source_gain_db,
      music:
        audio.music && music
          ? { url: audioContentUrl(project.id, music.id), trackSeconds: music.duration_seconds, config: audio.music }
          : null,
      cues: audio.sfx.map((cue) => ({ url: audioContentUrl(project.id, cue.asset_id), at_seconds: cue.at_seconds, gain_db: cue.gain_db })),
    };
  }, [audioActive, audio, audioAssets, shortSeconds, project.id]);
  useAudioPreview(mode === "preview" ? previewVideo : null, previewPlan, timeMap?.toShort);
  // Word-synced captions render only from a completed word timing (never silently phrase).
  const awaitingWords = captions && timing === "aligned_word" && !trackReady;
  const hookLength = [...normalizeHookText(hookText)].length;
  const hookInvalid = hookOn && (hookLength === 0 || hookLength > (spec?.hook.max_chars ?? 60));
  const blocked = awaitingAnalysis || awaitingWords || hookInvalid || visualsInvalid || cutsInvalid || effectsBad || regionsInvalid || correctionsBad || handleInvalid(handle) || teaserProblem(teaser, clipSeconds) !== null;
  const hookPreview: HookPreview | null =
    hookOn && !hookInvalid
      ? { text: normalizeHookText(hookText), style: hookStyle, position: hookPosition, duration: hookDuration }
      : null;
  // Visuals under the text layer: captions and the hook stay on top, as in the render.
  const overlay = (
    <>
      <VisualsLayer projectId={project.id} elements={visuals} assets={visualAssetMap} layout={visualLayout} />
      {brand && brand.logo && typeof brand.logo === "object" ? (
        <BrandLogoLayer
          logo={brand.logo as { asset_id: string; corner: LogoCorner; size: LogoSize }}
          captions={captions ? position : null}
          hook={hookOn ? { position: hookPosition, seconds: hookDuration } : null}
        />
      ) : null}
      {spec ? (
        <CaptionLayer
          spec={spec}
          preset={captions ? preset : null}
          position={position}
          cues={captions && previewReady ? shownCues : null}
          hook={hookPreview}
          showSafeArea={showSafeArea}
          sizeScale={SIZE_SCALE[lookSize]}
        />
      ) : null}
      {spec ? <HandleLayer state={handle} seconds={shortSeconds} area={spec.safe_area} /> : null}
      {platform !== "off" ? <PlatformOverlay platform={platform} /> : null}
      {comparing ? <OriginalLayer clipSrc={clipContentUrl(clip.id)} /> : null}
    </>
  );
  // What the chosen app's buttons and text cover: the captions' band and the hook's.
  const coverage = (() => {
    if (platform === "off" || !spec) return null;
    const size = { width: spec.output_width, height: spec.output_height };
    const look = spec.presets.find((p) => p.name === preset);
    // A caption line is centred and typically about 70 % of the frame wide.
    const captionBand = textBand(spec.positions[position], size, 2, (look?.size ?? 64) * SIZE_SCALE[lookSize] * 1.25, size.width * 0.7);
    const captionParts = captions ? coveredBy(platform, captionBand) : [];
    const hookLook = spec.hook.styles.find((h) => h.name === hookStyle);
    const hookBand = textBand(spec.hook.positions[hookPosition], size, 2, (hookLook?.size ?? 72) * 1.25, hookLook?.max_line_width);
    const hookParts = hookOn ? coveredBy(platform, hookBand) : [];
    return { name: PLATFORMS[platform].name, captionParts, hookParts };
  })();
  const match = blocked ? null : (edits?.find((e) => sameSettings(e, request)) ?? null);
  const matchActive = !!match && isEditActive(match.status) && !match.is_stale;
  const matchStuck = !!match && (match.status === "failed" || (isEditActive(match.status) && match.is_stale));
  const readyEdits = edits?.filter((e) => e.status === "ready") ?? [];
  const selected = edits?.find((e) => e.id === selectedId && e.status === "ready") ?? null;

  function upsert(edit: ClipEdit) {
    setEdits((current) => mergeJobs(current, [edit], EDIT_STAGES));
  }

  async function retry(edit: ClipEdit) {
    setRetryingId(edit.id);
    setActionError(null);
    try {
      const updated = await retryEdit(project.id, clip.video_id, clip.id, edit.id);
      upsert(updated);
      setPendingId(updated.id);
    } catch (err) {
      setActionError(handleError(err));
    } finally {
      setRetryingId(null);
    }
  }

  async function render() {
    if (busy || matchActive || blocked) return; // no duplicate submissions (the API deduplicates too)
    if (match?.status === "ready") {
      showRendered(match);
      return;
    }
    if (match && matchStuck) {
      await retry(match);
      return;
    }
    setBusy(true);
    setActionError(null);
    setJustFinished(false);
    try {
      const edit = await createEdit(project.id, clip.video_id, clip.id, request);
      window.dispatchEvent(new Event(RENDER_STARTED_EVENT)); // the render bar asks at once
      upsert(edit);
      setPendingId(edit.id);
    } catch (err) {
      setActionError(handleError(err));
    } finally {
      setBusy(false);
    }
  }

  function showRendered(edit: ClipEdit) {
    setSelectedId(edit.id);
    setMode("rendered");
    setJustFinished(false);
  }

  // What could not be loaded exactly (framing or word timing regenerated since), said plainly.
  const hydrationNotes = useMemo(() => {
    if (!loadedFrom || analysis === undefined || track === undefined) return [];
    return draftFromConfiguration(loadedFrom.configuration, {
      analysisId: analysis?.status === "completed" ? analysis.id : null,
      trackId: track?.status === "completed" ? track.id : null,
    }).notes;
  }, [loadedFrom, analysis, track]);

  const backToProject = `/projects/${project.id}/clips`;
  const renderedName = selected ? describeEdit(selected) : "";
  const audioLabel = audioSummary(audioRequest);
  const settingsSummary = `${layoutLabel(request.layout)} · ${captionSummary({
    captions_enabled: captions,
    caption_style: preset,
    caption_position: position,
    caption_timing: timing,
    hook_enabled: hookOn,
  })}${audioLabel ? ` · ${audioLabel}` : ""}${visuals.length ? ` · ${visualsSummary(visuals.length)}` : ""}${
    cuts.length ? ` · ${formatSeconds(cuts.reduce((sum, [a, b]) => sum + (b - a), 0))} cut` : ""
  }${teaser ? ` · ${formatSeconds(teaserSeconds(teaser))} teaser first` : ""}${captions && lookSummary(captionLook) ? ` · ${lookSummary(captionLook)}` : ""}${effects.length ? ` · ${effectsSummary(effects.length)}` : ""}${censorSection ? ` · ${censorSection.words.length} ${censorSection.words.length === 1 ? "word" : "words"} ${censor.sound === "bleep" ? "bleeped" : "silenced"}` : ""}`;

  const audioById = new Map((audioAssets ?? []).map((a) => [a.id, a]));
  const visualById = new Map((visualAssets ?? []).map((a) => [a.id, a]));
  const musicAsset = audio.music ? audioById.get(audio.music.asset_id) : undefined;
  const items = timelineItems({
    duration: shortSeconds,
    hook: { on: hookOn, text: hookText, seconds: hookDuration },
    visuals: visuals.map((v) => ({
      key: v.key,
      mode: v.mode,
      start: v.start_seconds,
      end: v.end_seconds,
      name: visualById.get(v.asset_id)?.display_name ?? "Visual",
    })),
    sfx: audio.sfx.map((cue) => {
      const asset = audioById.get(cue.asset_id);
      return { name: asset?.display_name.replace(/\.[a-z0-9]+$/i, "") ?? "Sound effect", at: cue.at_seconds, seconds: asset?.duration_seconds ?? null };
    }),
    effects: effects.map((e) => ({ key: e.key, kind: e.kind, start: e.start, end: e.end, name: effectName(e) })),
    music: audio.music
      ? {
          name: musicAsset?.display_name ?? "Music",
          end: musicEnd(audio.music.loop, musicAsset?.duration_seconds ?? 0, audio.music.source_start_seconds, shortSeconds),
        }
      : null,
  });
  const musicPeaks =
    audio.music && musicAsset && waveforms[audio.music.asset_id]
      ? heardPeaks(waveforms[audio.music.asset_id], audio.music, musicAsset.duration_seconds, shortSeconds)
      : null;
  const changeAudio = edit((next: AudioRequest) => {
    setAudioSection(true);
    setAudio(next);
  });
  const hookLimits = spec ? { min: spec.hook.min_seconds, max: spec.hook.max_seconds } : { min: 0.5, max: 5 };
  // How an item may be edited on the timeline: only timing the edit already supports, through
  // the same setters the forms use (the settings stay the one source of truth).
  const editFor = (item: TimelineItem): ItemEdit | null => {
    const edges = editableEdges(item.kind);
    const snapPoints = () => [
      0,
      shortSeconds,
      nowOnShort(),
      ...items.filter((other) => other.id !== item.id).flatMap((other) => [other.start, other.end]),
    ];
    const ref = item.ref;
    if (ref.type === "visual") {
      const element = visuals.find((v) => v.key === ref.key);
      if (!element) return null;
      const asset = visualById.get(element.asset_id);
      const facts = asset ? { kind: asset.kind, duration_seconds: asset.duration_seconds, width: asset.width, height: asset.height } : undefined;
      const at = (s: number, e: number) => visuals.map((v) => (v.key === ref.key ? { ...v, start_seconds: s, end_seconds: e } : v));
      return {
        edges,
        bounds: { duration: shortSeconds, minLength: MIN_ELEMENT_SECONDS },
        snapPoints,
        validate: (s, e) => {
          const next = at(s, e);
          return overlapProblems(next).get(ref.key) ?? elementProblems(next.find((v) => v.key === ref.key)!, facts, shortSeconds)[0] ?? null;
        },
        commit: (s, e) => {
          setTimelineMessage("");
          edit(setVisuals)(at(s, e));
        },
        remove: () => {
          edit(setVisuals)(visuals.filter((v) => v.key !== ref.key));
          setTimelineSelected(null);
          setTimelineMessage(`${item.label} removed.`);
        },
      };
    }
    if (ref.type === "effect") {
      const effect = effects.find((e) => e.key === ref.key);
      if (!effect) return null;
      const length = item.end - item.start;
      const flash = effect.kind === "flash";
      const at = (s: number, e: number) =>
        effects.map((x) => (x.key === ref.key ? { ...x, start: s, end: flash ? Math.round((s + length) * 100) / 100 : e } : x));
      return {
        edges,
        // A flash may start up to the very end (it is cut there), like a sound effect.
        bounds: flash ? { duration: shortSeconds + length, minLength: 0 } : { duration: shortSeconds, minLength: effect.kind === "zoom" ? 0.3 : 0.2, ...(effect.kind === "shake" ? { maxLength: 5 } : {}) },
        snapPoints,
        validate: (s, e) => {
          const next = at(s, e);
          return effectProblem(next.find((x) => x.key === ref.key)!, next, shortSeconds);
        },
        commit: (s, e) => {
          setTimelineMessage("");
          edit(setEffects)(at(s, e));
        },
        remove: () => {
          edit(setEffects)(effects.filter((x) => x.key !== ref.key));
          setTimelineSelected(null);
          setTimelineMessage(`${item.label} removed.`);
        },
      };
    }
    if (ref.type === "sfx") {
      const length = item.end - item.start;
      return {
        edges,
        // A sound effect may start up to the very end (its sound is cut there), so its own
        // length is allowed past the end on the timeline.
        bounds: { duration: shortSeconds + length, minLength: 0 },
        snapPoints,
        validate: (s) => (s > shortSeconds ? "A sound effect has to start before the end of the Short." : null),
        commit: (s) => {
          setTimelineMessage("");
          changeAudio({ ...audio, sfx: audio.sfx.map((cue, i) => (i === ref.index ? { ...cue, at_seconds: s } : cue)) });
        },
        remove: () => {
          changeAudio({ ...audio, sfx: audio.sfx.filter((_, i) => i !== ref.index) });
          setTimelineSelected(null);
          setTimelineMessage("Sound effect removed.");
        },
      };
    }
    if (ref.type === "hook") {
      return {
        edges,
        bounds: { duration: shortSeconds, minLength: hookLimits.min, maxLength: hookLimits.max },
        snapPoints,
        validate: () => null,
        commit: (_s, e) => {
          setTimelineMessage("");
          edit(setHookDuration)(Math.round(e * 10) / 10);
        },
      };
    }
    return null;
  };
  const timelineActions = {
    selectedId: timelineSelected,
    onSelect: (item: TimelineItem) => {
      setTimelineSelected(item.id);
      setTool(toolForItem(item.ref));
      // The preview shows it: a visual on screen, a sound effect about to play, the hook.
      const at = representativeTime(item);
      if (at !== null) seekShort(at);
    },
    editFor,
    onMessage: setTimelineMessage,
  };
  const onTrack = (key: ToolKey) => () => {
    setTimelineSelected(null);
    setTool(key);
  };

  const marks = toolMarks({
    awaitingAnalysis,
    awaitingWords,
    hookOn,
    hookInvalid,
    visuals: visuals.length,
    visualsInvalid,
    audioActive,
    branded: Boolean(brand) || handle.on,
    tightened: cuts.length > 0 || censor.words.length > 0,
    cutsInvalid,
    effects: effects.length,
    effectsInvalid: effectsBad,
  });
  const wordTimingNote = (
    trackRunning ? (
      <span className="inline-flex items-center gap-2">
        <Spinner /> Finding the timing of every word…
      </span>
    ) : (
      <div className="space-y-2">
        <p className="text-pretty">
          Pauses and censored words come from the timing of every spoken word. Find it once; word-synced
          captions use it too.
        </p>
        <Button size="sm" variant="secondary" onClick={() => void generateWordSync(!!track && track.status === "failed")} disabled={trackBusy}>
          Find word timing
        </Button>
        {trackError ? <p className="text-caption text-amber-200">{trackError}</p> : null}
      </div>
    )
  );
  const timingPanel = (
    <CaptionTimingPanel
      timing={timing}
      onTimingChange={edit(setTiming)}
      track={track}
      phraseAvailable={phraseAvailable}
      busy={trackBusy}
      error={trackError}
      onGenerate={() => void generateWordSync(false)}
      onRetry={() => void generateWordSync(true)}
    />
  );
  // Settings are kept only by rendering: say so plainly (there is no autosave).
  const saveNote =
    match?.status === "ready"
      ? "These settings are saved as a version."
      : matchActive
        ? "This version is saved once the render finishes."
        : "Not rendered yet. Rendering saves these settings as a new version; earlier versions are kept.";

  const canRender = !blocked && !matchActive && !matchStuck && match?.status !== "ready";

  // Keyboard shortcuts (the "?" sheet lists them). The listener stays put; it calls the latest
  // handler through a ref, so it sees the current settings without re-subscribing every render.
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const onShortcut = (action: ShortcutAction) => {
    switch (action.type) {
      case "undo":
      case "redo":
        stepHistory(action.type);
        return;
      case "help":
        setShortcutsOpen(true);
        return;
      case "compare":
        if (mode === "preview") setComparing((on) => !on);
        return;
      case "tool":
        setTool(TOOLS[action.index].key);
        return;
      case "render":
        if (canRender && !busy) void render();
        return;
      case "play":
        if (mode !== "preview" || !previewVideo) return;
        if (previewVideo.paused || previewVideo.ended) void previewVideo.play().catch(() => {});
        else previewVideo.pause();
        return;
      case "seek":
        if (mode !== "preview" || !previewVideo) return;
        seekShort(Math.min(shortSeconds, Math.max(0, nowOnShort() + action.by)));
        return;
    }
  };
  const shortcutRef = useRef(onShortcut);
  useEffect(() => {
    shortcutRef.current = onShortcut;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || document.querySelector("dialog[open]")) return;
      const action = editorShortcut(event, keyTarget(event.target));
      if (!action) return;
      event.preventDefault();
      shortcutRef.current(action);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const barText = matchActive
    ? "Rendering your Short…"
    : match?.status === "ready"
      ? "These settings are already rendered."
      : matchStuck
        ? "This render needs attention."
        : blocked
          ? "Something in the settings needs attention."
          : settingsSummary;

  // ---- primary action area -------------------------------------------------------------
  let action;
  if (matchActive && match) {
    action = (
      <div className="rounded-block border border-border bg-surface-2 p-3.5">
        <WorkingState
          label={editStageLabel(match).replace("…", "")}
          progress={match.status === "queued" ? null : match.progress_percent}
          progressLabel="Render progress"
          detail="Rendering your Short. You can keep adjusting settings or leave this page."
        />
      </div>
    );
  } else if (match?.status === "ready" && mode === "rendered" && selected?.id === match.id) {
    action = (
      <p className="rounded-block border border-border bg-surface-2 px-3.5 py-3 text-center text-small text-muted">
        This version is on screen. Change any setting to make another.
      </p>
    );
  } else if (match?.status === "ready") {
    action = (
      <div className="space-y-2">
        <Button size="lg" variant="secondary" className="w-full" onClick={() => showRendered(match)}>
          <Eye aria-hidden="true" />
          View this version
        </Button>
        <p className="text-center text-xs text-subtle">You already rendered these settings.</p>
      </div>
    );
  } else if (matchStuck && match) {
    action = (
      <div className="space-y-3">
        <InlineAlert title={match.status === "failed" ? "Render failed" : "Render stalled"}>
          We couldn&apos;t render this version of your Short.
          <span className="block text-xs text-subtle">
            {match.status === "failed" ? friendlyEditError(match) : "The render stopped responding."}
          </span>
        </InlineAlert>
        <Button size="lg" className="w-full" onClick={() => void retry(match)} disabled={retryingId === match.id}>
          <RotateCcw aria-hidden="true" />
          {retryingId === match.id ? "Retrying…" : "Retry render"}
        </Button>
      </div>
    );
  } else if (awaitingAnalysis) {
    action = (
      <div className="space-y-2">
        <Button size="lg" className="w-full" disabled>
          <Wand2 aria-hidden="true" />
          Render Short
        </Button>
        <p className="text-center text-xs text-subtle">
          {analysis && isAnalysisActive(analysis.status) && !analysis.is_stale
            ? "Available when the framing analysis finishes."
            : "Analyze the framing in Style first, or set a focal point."}
        </p>
      </div>
    );
  } else if (awaitingWords) {
    action = (
      <div className="space-y-2">
        <Button size="lg" className="w-full" disabled>
          <Wand2 aria-hidden="true" />
          Render Short
        </Button>
        <p className="text-center text-xs text-subtle">
          {trackRunning ? "Available when word sync finishes." : "Generate word sync in Captions first, or use phrase timing."}
        </p>
        {phraseAvailable ? (
          <Button variant="ghost" className="w-full" onClick={() => edit(setTiming)("phrase_fallback")}>
            Use phrase timing instead
          </Button>
        ) : null}
      </div>
    );
  } else if (hookInvalid) {
    action = (
      <div className="space-y-2">
        <Button size="lg" className="w-full" disabled>
          <Wand2 aria-hidden="true" />
          Render Short
        </Button>
        <p className="text-center text-xs text-subtle">
          {hookLength === 0 ? "Add opening text, or turn the opening off." : "Shorten the opening text to render."}
        </p>
      </div>
    );
  } else if (visualsInvalid) {
    action = (
      <div className="space-y-2">
        <Button size="lg" className="w-full" disabled>
          <Wand2 aria-hidden="true" />
          Render Short
        </Button>
        <p className="text-center text-xs text-subtle">Fix the highlighted items in Visuals to render.</p>
      </div>
    );
  } else {
    action = (
      <Button size="lg" className="w-full" onClick={() => void render()} disabled={busy || edits === null}>
        <Wand2 aria-hidden="true" />
        {busy ? "Starting…" : "Render Short"}
      </Button>
    );
  }

  return (
    <ShortTimeContext.Provider value={timeMap}>
      <PageHeader
        back={{ href: backToProject, label: "Moments" }}
        title="Edit Short"
        action={
          <>
            <ButtonLink href={autoEditHref(project.id, clip.id)} variant="secondary">
              <Wand2 aria-hidden="true" />
              Auto Edit
            </ButtonLink>
            {canRender && mode === "preview" ? (
              // The one Render Short on large screens; phones keep it in the panel and the bottom bar.
              <Button className="max-lg:hidden" onClick={() => void render()} disabled={busy || edits === null}>
                <Sparkles aria-hidden="true" />
                {busy ? "Starting…" : "Render Short"}
              </Button>
            ) : matchActive && mode === "preview" ? (
              <Button className="max-lg:hidden" disabled>
                <Spinner className="size-4" />
                Rendering…
              </Button>
            ) : null}
          </>
        }
        description={
          <span className="flex flex-col gap-3">
            <span className="inline-flex flex-wrap items-center gap-x-2">
              <span className="text-foreground">{clip.title}</span>
              <span className="tabular text-subtle">· {formatDuration(clip.duration_seconds)} clip</span>
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <OriginChips origin={origin} brand={brand} />
              {(() => {
                const state = RENDER_STATE[renderState({ blocked, stuck: matchStuck, active: matchActive, ready: match?.status === "ready" })];
                return (
                  <span role="status" title={saveNote}>
                    <StatusPill tone={state.tone}>{state.label}</StatusPill>
                  </span>
                );
              })()}
            </span>
          </span>
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 max-lg:pb-16 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6 xl:grid-cols-[minmax(0,1fr)_440px] xl:gap-8">
        {/* Stage: the video is the focal point. */}
        <section aria-label="Stage" ref={stageRef} className="min-w-0 scroll-mt-20 lg:col-start-1 lg:row-start-1">
          <div className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-control border border-border bg-surface-2 p-0.5" role="group" aria-label="Stage view">
                <button
                  type="button"
                  aria-pressed={mode === "preview"}
                  onClick={() => setMode("preview")}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-small font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:h-11 ${
                    mode === "preview" ? "bg-surface-3 text-foreground shadow-[inset_0_0_0_1px_var(--border-strong)]" : "text-muted hover:text-foreground"
                  }`}
                >
                  <Eye aria-hidden="true" className="size-3.5" />
                  Preview
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "rendered"}
                  disabled={readyEdits.length === 0}
                  onClick={() => {
                    const target = selected ?? readyEdits[0];
                    if (target) showRendered(target);
                  }}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-small font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:h-11 disabled:cursor-not-allowed disabled:opacity-40 ${
                    mode === "rendered" ? "bg-surface-3 text-foreground shadow-[inset_0_0_0_1px_var(--border-strong)]" : "text-muted hover:text-foreground"
                  }`}
                >
                  <Smartphone aria-hidden="true" className="size-3.5" />
                  Rendered Short
                </button>
              </div>
              <div className="flex items-center gap-3">
                {mode === "preview" ? <CompareToggle on={comparing} onChange={setComparing} /> : null}
                {mode === "preview" ? <PlatformPicker value={platform} onChange={setPlatform} /> : null}
                {mode === "preview" && spec ? <SafeAreaToggle checked={showSafeArea} onChange={setShowSafeArea} /> : null}
                <span className="tabular hidden text-xs text-subtle sm:inline">9:16 · 1080 × 1920</span>
              </div>
            </div>

            {mode === "rendered" && selected ? (
              <div className="animate-fade-in space-y-4">
                <NineBySixteenFrame label={`Rendered short: ${renderedName}`}>
                  <video
                    key={selected.id}
                    controls
                    playsInline
                    preload="metadata"
                    src={editContentUrl(selected.id)}
                    className="size-full bg-black object-contain"
                    aria-label={`Rendered short: ${renderedName}`}
                  />
                </NineBySixteenFrame>
                {justFinished ? (
                  <p role="status" className="flex items-center justify-center gap-2 text-sm text-emerald-200">
                    <CheckCircle2 aria-hidden="true" className="size-4" />
                    Your Short is ready.
                  </p>
                ) : null}
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">{renderedName}</p>
                  <p className="tabular text-xs text-subtle">
                    Rendered MP4 · {selected.duration_seconds != null ? formatDuration(selected.duration_seconds) : ""} · 1080 × 1920
                  </p>
                </div>
                <div className="flex flex-col items-stretch justify-center gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <a
                    href={editDownloadUrl(selected.id)}
                    download
                    className={buttonClasses("primary", "md")}
                    aria-label={`Download short — ${renderedName}`}
                  >
                    <Download aria-hidden="true" />
                    Download short
                  </a>
                  <Link href={`/shorts/${selected.id}`} className={buttonClasses("secondary", "md")}>
                    <Smartphone aria-hidden="true" />
                    View Short
                  </Link>
                  {publishing?.enabled ? (
                    <PublishToYouTube editId={selected.id} editName={renderedName} returnTo={`/projects/${project.id}/clips/${clip.id}?edit=${selected.id}`} />
                  ) : null}
                  <Button variant="secondary" onClick={() => setMode("preview")}>
                    <Plus aria-hidden="true" />
                    Create another version
                  </Button>
                  <Link href={backToProject} className={buttonClasses("ghost", "md")}>
                    <ArrowLeft aria-hidden="true" />
                    Back to clips
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  {facecamLayout && regions ? (
                    <FacecamPreview
                      clipSrc={clipContentUrl(clip.id)}
                      layout={facecamLayout}
                      regions={regions}
                      overlay={overlay}
                      onVideo={setPreviewVideo}
                      effects={previewEffects}
                    />
                  ) : smart && sourceWidth && sourceHeight ? (
                    <ReframedPreview
                      clipSrc={clipContentUrl(clip.id)}
                      sourceWidth={sourceWidth}
                      sourceHeight={sourceHeight}
                      framing={framing}
                      overlay={overlay}
                      onVideo={setPreviewVideo}
                      effects={previewEffects}
                      badge={
                        framing.kind === "center" ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-caption font-medium text-white backdrop-blur-sm">
                            <ScanFace aria-hidden="true" className="size-3" />
                            Centered until framing is analyzed
                          </span>
                        ) : null
                      }
                    />
                  ) : (
                    <PreviewStage
                      clipSrc={clipContentUrl(clip.id)}
                      layout={smart ? "center_crop" : layout}
                      overlay={overlay}
                      onVideo={setPreviewVideo}
                      effects={previewEffects}
                    />
                  )}
                </div>
                {coverage ? (
                  <div className="mx-auto max-w-sm space-y-2 rounded-control border border-border bg-surface-2 p-3 text-small" role="status">
                    {coverage.captionParts.length || coverage.hookParts.length ? (
                      <>
                        {coverage.captionParts.length ? (
                          <p className="text-pretty text-foreground">
                            In {coverage.name}, your captions may sit under {joinParts(coverage.captionParts)}.
                          </p>
                        ) : null}
                        {coverage.hookParts.length ? (
                          <p className="text-pretty text-foreground">
                            In {coverage.name}, your opening hook may sit under {joinParts(coverage.hookParts)}.
                          </p>
                        ) : null}
                        {coverage.captionParts.length && position !== "center" && !(hookOn && hookPosition === "center") ? (
                          <Button variant="secondary" size="sm" onClick={() => edit(setPosition)("center")}>
                            Move captions to the middle
                          </Button>
                        ) : null}
                      </>
                    ) : (
                      <p className="text-pretty text-foreground">In {coverage.name}, your captions and hook stay clear of the app&apos;s buttons.</p>
                    )}
                    <p className="text-caption text-subtle">The app&apos;s layout is approximate and changes with the phone and the app&apos;s version. It is never part of the rendered Short.</p>
                  </div>
                ) : null}
                <p className="mx-auto max-w-sm text-center text-caption text-pretty text-subtle">
                  Live preview with the renderer&apos;s own caption lines and timing; sizes are close, not pixel-exact. The
                  rendered Short is the final result.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Settings: everything the server accepts, nothing it does not, in five tool groups. */}
        <aside
          id={`${id}-settings`}
          aria-label="Edit settings"
          className="flex flex-col self-start rounded-card border border-border bg-surface shadow-card lg:col-start-2 lg:row-start-1 lg:max-h-[calc(100dvh-6rem)]"
        >
          <div className="space-y-3 border-b border-border px-4 pt-4 pb-3 sm:px-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-title text-foreground">Settings</h2>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2"
                  onClick={() => stepHistory("undo")}
                  disabled={!canUndo(history)}
                  aria-label="Undo"
                  title="Undo (⌘Z)"
                >
                  <Undo2 aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2"
                  onClick={() => stepHistory("redo")}
                  disabled={!canRedo(history)}
                  aria-label="Redo"
                  title="Redo (⇧⌘Z)"
                >
                  <Redo2 aria-hidden="true" />
                </Button>
                <Button variant="ghost" size="sm" onClick={resetToDefaults}>
                  <RotateCcw aria-hidden="true" />
                  Reset
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2 pointer-coarse:hidden"
                  onClick={() => setShortcutsOpen(true)}
                  aria-label="Keyboard shortcuts"
                  title="Keyboard shortcuts (?)"
                >
                  <Keyboard aria-hidden="true" />
                </Button>
              </div>
              <ShortcutsSheet open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
              <p className="sr-only" role="status">
                {historyMessage}
              </p>
            </div>
            {loadedFrom ? (
              <div role="status" className="space-y-1.5 rounded-control border border-border bg-surface-2 px-3 py-2.5 text-xs">
                <p className="flex items-start gap-2 text-muted">
                  <History aria-hidden="true" className="mt-px size-3.5 shrink-0" />
                  <span>
                    Loaded the settings of <span className="break-words text-foreground">{loadedFrom.label}</span>.
                    {loadedFrom.href ? (
                      <>
                        {" "}
                        <Link href={loadedFrom.href} className="text-accent-soft underline-offset-2 hover:underline">
                          Back to the draft
                        </Link>
                      </>
                    ) : null}
                  </span>
                </p>
                {hydrationNotes.map((note) => (
                  <p key={note} className="pl-5.5 text-amber-200">
                    {note}
                  </p>
                ))}
              </div>
            ) : null}
            <ToolTabs
              label="Tools"
              idBase={`${id}-tool`}
              value={tool}
              onChange={setTool}
              items={TOOLS.map((t) => ({ ...t, icon: TOOL_ICONS[t.key], mark: marks[t.key] }))}
            />
          </div>
          <div data-scroll-panel className="min-h-0 flex-1 px-4 py-5 sm:px-5 lg:overflow-y-auto">
            <div {...toolPanelProps(`${id}-tool`, "style", tool === "style")} className="space-y-3 focus-visible:outline-none">
              <LayoutPicker value={layout} onChange={chooseLayout} name={`${id}-layout`} />
              {facecamLayout ? (
                regions && sourceWidth && sourceHeight ? (
                  <div className="animate-fade-in">
                    <FacecamBoxes
                      layout={facecamLayout}
                      regions={regions}
                      onChange={edit(setRegions)}
                      sourceWidth={sourceWidth}
                      sourceHeight={sourceHeight}
                      clipSrc={clipContentUrl(clip.id)}
                    />
                  </div>
                ) : (
                  <p className="text-small text-muted">The clip&apos;s size is not known yet; generate the clip again to place a facecam.</p>
                )
              ) : null}
              {smart ? (
                <div className="animate-fade-in space-y-2">
                  <SmartReframePanel
                    name={`${id}-framing`}
                    mode={framingMode}
                    onModeChange={edit(setFramingMode)}
                    analysis={analysis}
                    busy={analysisBusy}
                    onAnalyze={() => void analyze(false)}
                    onRetry={() => void analyze(true)}
                    posterSrc={clipContentUrl(clip.id)}
                    sourceWidth={sourceWidth ?? 16}
                    sourceHeight={sourceHeight ?? 9}
                    focusX={focus.x}
                    focusY={focus.y}
                    onFocusChange={(x, y) => edit(setFocus)({ x, y })}
                  />
                  {analysisError ? (
                    <InlineAlert title="Smart framing is unavailable">{analysisError}</InlineAlert>
                  ) : null}
                </div>
              ) : null}
            </div>
            <div {...toolPanelProps(`${id}-tool`, "tighten", tool === "tighten")} className="focus-visible:outline-none">
              <TightenPanel
                state={tighten}
                onChange={edit(setTighten)}
                clipSeconds={clipSeconds}
                words={trackReady ? words : null}
                wordsNote={wordTimingNote}
                playhead={() => previewVideo?.currentTime ?? 0}
                onSeek={(t) => previewVideo && setMediaTime(previewVideo, t)}
              />
              <div className="mt-6 border-t border-border pt-6">
                <CensorPanel
                  state={censor}
                  onChange={edit(setCensor)}
                  words={trackReady ? spoken : null}
                  trackId={trackReady ? trackId : null}
                  wordsNote={wordTimingNote}
                  isRemoved={(t) => cuts.some(([a, b]) => t > a && t < b)}
                  onSeek={(t) => previewVideo && setMediaTime(previewVideo, t)}
                />
              </div>
            </div>
            <div {...toolPanelProps(`${id}-tool`, "captions", tool === "captions")} className="space-y-4 focus-visible:outline-none">
              <CaptionSwitch checked={captions} onChange={edit(setCaptions)} />
              {captions ? (
                <div className="animate-fade-in space-y-4">
                  {/* Word sync must exist before word-synced captions can render, so it is never tucked away then. */}
                  {awaitingWords ? timingPanel : null}
                  {spec ? (
                    <PresetCards
                      spec={spec}
                      value={preset}
                      onChange={(next) => {
                        edit(setPreset)(next);
                        // One word / Reveal show words as they are spoken: they need word sync.
                        if (spec.presets.find((p) => p.name === next)?.needs_word_timing) setTiming("aligned_word");
                      }}
                      name={`${id}-preset`}
                      disabled={!captions}
                    />
                  ) : null}
                  {typeof brand?.caption_emphasis === "string" ? (
                    <p className="flex items-center gap-2 rounded-block border border-border bg-surface-2/60 px-3 py-2 text-small text-muted">
                      <span aria-hidden="true" className="size-4 shrink-0 rounded-full ring-1 ring-white/20" style={{ background: brand.caption_emphasis }} />
                      The spoken word uses your brand colour.
                    </p>
                  ) : null}
                  <PositionPicker
                    value={position}
                    onChange={edit(setPosition)}
                    name={`${id}-position`}
                    disabled={!captions}
                    taken={hookOn ? hookPosition : null}
                  />
                  {awaitingWords ? null : (
                    <details className="group rounded-block border border-border">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-block px-3 text-sm text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
                        <span>
                          Advanced
                          <span className="ml-2 text-caption text-subtle">
                            Timing · {timing === "aligned_word" ? "word synced" : "phrase timed"}
                          </span>
                        </span>
                        <span aria-hidden="true" className="text-subtle transition-transform group-open:rotate-180">
                          ▾
                        </span>
                      </summary>
                      <div className="border-t border-border p-3">{timingPanel}</div>
                    </details>
                  )}
                  <div className="border-t border-border pt-4">
                    <CaptionLookPanel
                      state={captionLook}
                      onChange={edit(setCaptionLook)}
                      words={trackReady ? spoken : null}
                      trackId={trackReady ? trackId : null}
                      wordSynced={timing === "aligned_word"}
                      wordsNote={wordTimingNote}
                      onSeek={(t) => previewVideo && setMediaTime(previewVideo, t)}
                    />
                  </div>
                  <div className="border-t border-border pt-4">
                    <CorrectionsPanel
                      state={corrections}
                      onChange={edit(setCorrections)}
                      words={trackReady ? spoken : null}
                      trackId={trackReady ? trackId : null}
                      wordsNote={wordTimingNote}
                      onSeek={(t) => previewVideo && setMediaTime(previewVideo, t)}
                    />
                  </div>
                </div>
              ) : null}
            </div>
            <div {...toolPanelProps(`${id}-tool`, "opening", tool === "opening")} className="focus-visible:outline-none">
              {spec ? (
                <HookPanel
                  spec={spec}
                  enabled={hookOn}
                  onEnabled={(on) => {
                    touched.current = true;
                    // The hook never shares the captions' position: start it somewhere free.
                    if (on && captions && hookPosition === position) setHookPosition(position === "top" ? "center" : "top");
                    setHookOn(on);
                  }}
                  text={hookText}
                  onText={edit(setHookText)}
                  style={hookStyle}
                  onStyle={edit(setHookStyle)}
                  position={hookPosition}
                  onPosition={edit(setHookPosition)}
                  duration={hookDuration}
                  onDuration={edit(setHookDuration)}
                  captionPosition={captions ? position : null}
                  emojiOmitted={spec.emoji === "omitted"}
                />
              ) : (
                <Skeleton className="h-24 rounded-block" />
              )}
              <div className="mt-6 border-t border-border pt-6">
                <TeaserPanel
                  teaser={teaser}
                  onChange={edit(setTeaser)}
                  clipSeconds={clipSeconds}
                  clipTime={() => previewVideo?.currentTime ?? 0}
                  onPreview={() => {
                    if (!previewVideo) return;
                    seekShort(0);
                    void previewVideo.play().catch(() => {});
                  }}
                />
              </div>
              <div className="mt-4">
                <HookIdeas
                  projectId={project.id}
                  videoId={clip.video_id}
                  clipId={clip.id}
                  market={project.market}
                  language={project.content_language === "auto" ? null : project.content_language}
                  onUse={(text) => {
                    touched.current = true;
                    if (!hookOn) {
                      if (captions && hookPosition === position) setHookPosition(position === "top" ? "center" : "top");
                      setHookOn(true);
                    }
                    setHookText(text);
                  }}
                />
              </div>
            </div>
            <div {...toolPanelProps(`${id}-tool`, "effects", tool === "effects")} className="focus-visible:outline-none">
              <EffectsPanel
                effects={effects}
                onChange={edit(setEffects)}
                duration={shortSeconds}
                playhead={nowOnShort}
                selectedKey={timelineSelected?.startsWith("effect:") ? timelineSelected.slice("effect:".length) : null}
                onSelect={(key) => setTimelineSelected(`effect:${key}`)}
                onSeek={(t) => {
                  seekShort(t);
                }}
              />
            </div>
            <div {...toolPanelProps(`${id}-tool`, "visuals", tool === "visuals")} className="focus-visible:outline-none">
              <VisualsPanel
                projectId={project.id}
                videoId={clip.video_id}
                clipId={clip.id}
                duration={shortSeconds}
                video={previewVideo}
                assets={visualAssets}
                onUploaded={visualUploaded}
                elements={visuals}
                onChange={edit(setVisuals)}
                selected={timelineSelected?.startsWith("visual:") ? timelineSelected.slice("visual:".length) : null}
                onSelect={(key) => setTimelineSelected(key ? `visual:${key}` : null)}
              />
            </div>
            <div {...toolPanelProps(`${id}-tool`, "sound", tool === "sound")} className="focus-visible:outline-none">
              <AudioPanel
                projectId={project.id}
                value={audio}
                onChange={edit((next: AudioRequest) => {
                  setAudioSection(true);
                  setAudio(next);
                })}
                assets={audioAssets}
                waveforms={waveforms}
                limits={audioLimits}
                duration={shortSeconds}
                video={previewVideo}
                onUploaded={audioUploaded}
                selectedCue={timelineSelected?.startsWith("sfx:") ? Number(timelineSelected.slice("sfx:".length)) : null}
              />
            </div>
            <div {...toolPanelProps(`${id}-tool`, "brand", tool === "brand")} className="space-y-6 focus-visible:outline-none">
              <HandleTagPanel state={handle} onChange={edit(setHandle)} />
              <BrandPanel
                brand={brand}
                origin={origin}
                onBrand={(next, from) => {
                  touched.current = true;
                  setBrand(next);
                  setOrigin(from);
                }}
                templateSettings={() =>
                  settingsFromEditor({
                    layout,
                    manual,
                    captions,
                    preset,
                    position,
                    hookOn,
                    hookStyle,
                    hookPosition,
                    hookDuration,
                    visuals: visuals.length,
                    musicGainDb: audio.music ? audio.music.gain_db : null,
                    ducking: audio.music ? audio.music.ducking : null,
                    sfx: audio.sfx.length,
                    normalize: audio.normalize,
                    brand: brand
                      ? { logo: Boolean(brand.logo), endCardSeconds: (brand.end_card as { seconds?: number } | undefined)?.seconds ?? null }
                      : null,
                  })
                }
              />
            </div>
          </div>
          {/* Always reachable: sticks to the bottom of the screen on phones, of the panel on desktop. */}
          <div ref={footerRef} className="sticky bottom-0 z-10 space-y-3 rounded-b-card border-t border-border bg-surface px-4 py-4 sm:px-5">
            <p className="text-xs text-muted">
              <span className="text-subtle">Output: </span>
              {settingsSummary}
            </p>
            <div className={canRender ? "lg:hidden" : ""}>{action}</div>
            <p className="text-caption text-pretty text-subtle">{saveNote}</p>
            {actionError ? (
              <InlineAlert title="The render could not start">{actionError}</InlineAlert>
            ) : null}
          </div>
        </aside>

        {/* The timeline: the visual map of this Short (preview only; the rendered Short plays on its own). */}
        {mode === "preview" ? (
          <div className="min-w-0 lg:col-span-2 lg:col-start-1 lg:row-start-2">
            <EditorTimeline
              duration={shortSeconds}
              video={previewVideo}
              timeMap={timeMap}
              message={timelineMessage}
              selection={(() => {
                const picked = timelineSelected === "captions" ? null : items.find((i) => i.id === timelineSelected);
                if (!timelineSelected) return null;
                return {
                  text: picked ? itemTooltip(picked, shortSeconds) : "Captions",
                  onEdit: () => document.getElementById(`${id}-settings`)?.scrollIntoView({ block: "start", behavior: "smooth" }),
                };
              })()}
              footer={
                (brand?.end_card as { seconds?: number } | undefined)?.seconds
                  ? `Your end card adds ${(brand?.end_card as { seconds: number }).seconds} s after the clip; it appears in the rendered Short, not in this preview.`
                  : undefined
              }
            >
              <VideoTrack
                src={clipContentUrl(clip.id)}
                toClip={timeMap?.toClip}
                marks={timeMap ? [
                  ...(teaser ? [{ at: teaserSeconds(teaser), kind: "join" as const }] : []),
                  ...kept.slice(1).map(([start]) => ({ at: place(start), kind: "join" as const })),
                  ...tighten.splits.filter((s) => !cuts.some(([a, b]) => s > a && s < b)).map((s) => ({ at: place(s), kind: "split" as const })),
                ] : tighten.splits.map((s) => ({ at: s, kind: "split" as const }))}
              />
              <OpeningTrack items={items.filter((i) => i.track === "opening")} actions={timelineActions} onAdd={onTrack("opening")} />
              <VisualsTrack items={items.filter((i) => i.track === "visuals")} actions={timelineActions} onAdd={onTrack("visuals")} />
              <EffectsTrack items={items.filter((i) => i.track === "effects")} actions={timelineActions} onAdd={onTrack("effects")} />
              <CaptionsTrack
                enabled={captions}
                cues={
                  shownCues && teaser
                    ? teaserCues(shownCues, teaser, (t) => place(t) - teaserSeconds(teaser), (cue) => place(cue.end) - place(cue.start) >= 0.001)
                    : timeMap && shownCues
                      ? shortCues(shownCues, place)
                      : shownCues
                }
                selected={timelineSelected === "captions"}
                onSelect={() => {
                  setTimelineSelected("captions");
                  setTool("captions");
                }}
                onAdd={onTrack("captions")}
              />
              <SoundTrack items={items.filter((i) => i.track === "sound")} actions={timelineActions} onAdd={onTrack("sound")} />
              <MusicTrack item={items.find((i) => i.track === "music") ?? null} peaks={musicPeaks} actions={timelineActions} onAdd={onTrack("sound")} />
            </EditorTimeline>
          </div>
        ) : null}

        {/* Versions of this clip, named by their settings. */}
        <section aria-labelledby="versions-heading" className="min-w-0 lg:col-span-2 lg:col-start-1 lg:row-start-3">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="versions-heading" className="text-sm font-medium text-muted">
              Versions{edits && edits.length > 0 ? <span className="tabular text-subtle"> · {edits.length}</span> : null}
            </h2>
          </div>
          {edits === null && !loadError ? (
            <div role="status" aria-label="Loading versions" className="space-y-2">
              <Skeleton className="h-[78px] rounded-block" />
              <Skeleton className="h-[78px] rounded-block" />
            </div>
          ) : loadError ? (
            <ErrorState title="Versions could not be loaded" message={loadError} onRetry={() => void refresh()} />
          ) : edits && edits.length > 0 ? (
            <VersionList
              edits={edits}
              total={editTotal}
              selectedId={mode === "rendered" ? selectedId : null}
              onSelect={showRendered}
              onRetry={(edit) => void retry(edit)}
              retryingId={retryingId}
            />
          ) : (
            <EmptyState
              compact
              icon={Smartphone}
              title="No versions yet"
              description="Create a vertical version ready for short-form platforms."
            />
          )}
        </section>
      </div>
      {!footerVisible && mode === "preview" ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <p className="min-w-0 flex-1 truncate text-small text-muted">{barText}</p>
            {canRender ? (
              <Button size="sm" onClick={() => void render()} disabled={busy || edits === null}>
                <Wand2 aria-hidden="true" />
                {busy ? "Starting…" : "Render Short"}
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => footerRef.current?.scrollIntoView({ block: "end" })}>
                Settings
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </ShortTimeContext.Provider>
  );
}

/** /projects/[id]/clips/[clipId] — the focused short-form editing workspace for one clip. */
export function ShortEditorView() {
  const { id, clipId } = useParams<{ id: string; clipId: string }>();
  const load = useCallback(() => loadProjectClip(id, clipId), [id, clipId]);
  const { data, error, loading, reload } = useApi(load);

  if (loading) {
    return (
      <div role="status" aria-label="Loading the editor">
        <Skeleton className="mb-3 h-4 w-32" />
        <Skeleton className="mb-8 h-8 w-72" />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
          <Skeleton className="h-[640px] rounded-card" />
          <Skeleton className="h-[640px] rounded-card" />
        </div>
      </div>
    );
  }
  if (error || !data) {
    const notFound = error === "Clip not found" || error === "Project not found";
    return (
      <>
        <PageHeader back={{ href: isProjectId(id) ? `/projects/${id}/clips` : "/projects", label: "Moments" }} title="Edit Short" />
        {notFound ? (
          <EmptyState
            icon={Clapperboard}
            title="Clip not found"
            description="This clip does not exist or you do not have access to it."
            action={<ButtonLink href="/projects" variant="secondary">Back to projects</ButtonLink>}
          />
        ) : (
          <ErrorState title="The editor couldn't be loaded" message={error ?? "Try again."} onRetry={reload} />
        )}
      </>
    );
  }
  if (data.clip.status !== "ready") {
    return (
      <>
        <PageHeader back={{ href: `/projects/${id}/clips`, label: "Moments" }} title="Edit Short" />
        <EmptyState
          icon={Clapperboard}
          title="This clip isn't ready yet"
          description="Editing starts once the clip has been prepared."
          action={<ButtonLink href={`/projects/${id}/clips`} variant="secondary">Back to clips</ButtonLink>}
        />
      </>
    );
  }
  return <Editor project={data.project} clip={data.clip} />;
}
