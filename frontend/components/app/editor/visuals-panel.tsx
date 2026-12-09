"use client";

import { revealInPanel } from "@/lib/reveal";
import {
  CheckCircle2,
  Clapperboard,
  Film,
  Image as ImageIcon,
  Layers,
  PictureInPicture2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
  Wand2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useShortTime } from "@/components/app/editor/caption-layer";
import { LibraryBrowser } from "@/components/app/editor/library-browser";
import { AssetChooser } from "@/components/app/editor/asset-chooser";
import { bestSceneText } from "@/components/app/use-visual-search";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { InlineAlert } from "@/components/ui/inline-alert";
import { Spinner } from "@/components/ui/progress";
import { errorMessage } from "@/lib/api";
import {
  BROLL_ACTIVE,
  brollStage,
  getBrollState,
  methodNote,
  retryBroll,
  setSuggestionStatus,
  startBroll,
  type BrollMatch,
  type BrollStage,
  type BrollState,
  type BrollSuggestion,
} from "@/lib/broll";
import { usePolling } from "@/lib/use-polling";
import type { Messages } from "@/lib/i18n/messages";
import {
  elementProblemKinds,
  FADE_RANGE,
  formatSeconds,
  fulfills,
  MAX_ELEMENTS,
  MIN_ELEMENT_SECONDS,
  newElement,
  OPACITY_RANGE,
  overlapProblemKinds,
  VISUAL_MODES,
  type OverlapProblem,
  type VisualElementDraft,
  type VisualMode,
  type VisualPosition,
  type VisualProblem,
} from "@/lib/visual-elements";
import {
  chooserFilter,
  chooserOverlayHint,
  formatVisualDuration,
  matchedBy,
  sceneClock,
  sceneOffset,
  visualContentUrl,
  visualThumbnailUrl,
  type VisualAsset,
} from "@/lib/visuals";

const field =
  "h-9 w-full rounded-control border border-border bg-white/[0.03] px-2.5 text-sm text-foreground outline-none focus:border-accent/60 focus-visible:ring-2 focus-visible:ring-accent/40";

type Chooser = { suggestion: BrollSuggestion | null; replace: string | null } | null;
type Words = Messages["assets"];

/** A visual element's problem in the interface language (the editor's other views can word the
 * kinds from `elementProblemKinds` / `overlapProblemKinds` with this too). */
export function visualProblemText(words: Words, problem: VisualProblem | OverlapProblem): string {
  const text = words.visuals.problems[problem];
  return typeof text === "function" ? text(MIN_ELEMENT_SECONDS) : text;
}

function stageText(words: Words, stage: BrollStage): string {
  return stage.kind === "found" ? words.visuals.stage.found(stage.count) : words.visuals.stage[stage.kind];
}

/** The editor's Visuals section: AI suggestions, the creator's elements, a light timeline. */
export function VisualsPanel({
  projectId,
  videoId,
  clipId,
  duration,
  video,
  assets,
  onUploaded,
  elements,
  onChange,
  selected,
  onSelect,
}: {
  projectId: string;
  videoId: string;
  clipId: string;
  duration: number;
  video: HTMLVideoElement | null;
  assets: VisualAsset[] | null;
  onUploaded: (asset: VisualAsset) => void;
  elements: VisualElementDraft[];
  onChange: (elements: VisualElementDraft[]) => void;
  /** The visual selected here or on the timeline (one selection for both). */
  selected: string | null;
  onSelect: (key: string | null) => void;
}) {
  // Tighten: the playhead and suggestions on the Short's timeline (suggestions are clip time).
  const toShort = useShortTime();
  const m = useMessages();
  const words = m.assets;
  const [state, setState] = useState<BrollState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chooser, setChooser] = useState<Chooser>(null);
  const setSelected = onSelect;
  const byId = useMemo(() => new Map((assets ?? []).map((a) => [a.id, a])), [assets]);

  const load = useCallback(
    () =>
      getBrollState(projectId, videoId, clipId)
        .then((next) => {
          setState(next);
          setError(null);
        })
        .catch((failure) => setError(errorMessage(failure))),
    [projectId, videoId, clipId],
  );
  useEffect(() => {
    void load();
  }, [load]);
  const analysis = state?.analysis ?? null;
  const active = !!analysis && BROLL_ACTIVE.includes(analysis.status) && !analysis.is_stale;
  usePolling(active, load, analysis?.id ?? "none");

  async function suggest(kind: "start" | "regenerate" | "retry") {
    setBusy(true);
    setError(null);
    try {
      if (kind === "retry" && analysis) await retryBroll(projectId, videoId, clipId, analysis.id);
      else await startBroll(projectId, videoId, clipId, kind === "regenerate");
      await load();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  async function decide(suggestion: BrollSuggestion, status: BrollSuggestion["status"]) {
    setState((current) =>
      current ? { ...current, suggestions: current.suggestions.map((s) => (s.id === suggestion.id ? { ...s, status } : s)) } : current,
    );
    try {
      await setSuggestionStatus(projectId, videoId, clipId, suggestion.id, status);
    } catch (failure) {
      setError(errorMessage(failure));
      void load();
    }
  }

  const replacingMode = chooser?.replace ? (elements.find((e) => e.key === chooser.replace)?.mode ?? null) : null;

  function playhead() {
    return video ? Math.min(toShort(video.currentTime || 0), Math.max(0, duration - 0.5)) : 0;
  }

  function pick(asset: VisualAsset, scene: number | null = null) {
    const context = chooser;
    setChooser(null);
    if (context) placeAsset(asset, context, scene);
  }

  function placeAsset(asset: VisualAsset, context: NonNullable<Chooser>, scene: number | null = null) {
    if (context.replace) {
      const replaced = (e: VisualElementDraft): VisualElementDraft => ({
        ...e,
        asset_id: asset.id,
        asset_offset_seconds: 0,
        loop: false,
        mode: asset.kind === "video" && !asset.has_alpha && e.mode === "overlay" ? "pip" : e.mode,
        size: e.size === "full" && !(e.mode === "overlay") ? "medium" : e.size,
      });
      onChange(elements.map((e) => (e.key === context.replace ? replaced(e) : e)));
      return;
    }
    if (elements.length >= MAX_ELEMENTS) return;
    const suggestion = context.suggestion;
    const created = suggestion
      ? newElement(asset.id, asset, toShort(suggestion.start), duration, "cutaway", toShort(suggestion.end))
      : newElement(asset.id, asset, playhead(), duration);
    // A video matched by what it shows starts at its matched scene (never past its end).
    const element =
      asset.kind === "video" && scene != null
        ? {
            ...created,
            asset_offset_seconds: sceneOffset(scene, created.end_seconds - created.start_seconds, asset.duration_seconds),
          }
        : created;
    onChange([...elements, element].sort((a, b) => a.start_seconds - b.start_seconds));
    setSelected(element.key);
    if (suggestion) void decide(suggestion, "accepted");
  }

  const overlaps = useMemo(() => overlapProblemKinds(elements), [elements]);
  const suggestions = state?.suggestions ?? [];
  const open = suggestions.filter((s) => s.status !== "dismissed");
  const dismissed = suggestions.filter((s) => s.status === "dismissed");
  const noteKind = analysis?.status === "completed" ? methodNote(analysis.method) : null;
  const note = noteKind ? words.visuals.method[noteKind] : null;

  return (
    <section aria-labelledby="visuals-heading" className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 id="visuals-heading" className="text-sm font-semibold text-foreground">
            {words.visuals.title}
          </h3>
          <p className="mt-0.5 text-xs text-muted">{words.visuals.description}</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setChooser({ suggestion: null, replace: null })}
          disabled={elements.length >= MAX_ELEMENTS}
        >
          <Plus aria-hidden="true" />
          {words.visuals.add}
        </Button>
      </div>

      {/* --- AI suggestions --------------------------------------------------------------- */}
      <div className="space-y-3 rounded-block border border-border bg-surface-2/60 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-small font-medium text-foreground">
            <Sparkles aria-hidden="true" className="size-3.5 text-accent-soft" />
            {words.visuals.suggestions}
          </p>
          {!analysis ? (
            <Button size="sm" onClick={() => void suggest("start")} disabled={busy}>
              <Wand2 aria-hidden="true" />
              {busy ? words.visuals.starting : words.visuals.suggest}
            </Button>
          ) : analysis.status === "failed" || analysis.is_stale ? (
            <Button size="sm" variant="secondary" onClick={() => void suggest("retry")} disabled={busy}>
              <RotateCcw aria-hidden="true" />
              {m.common.tryAgain}
            </Button>
          ) : analysis.status === "completed" ? (
            <Button size="sm" variant="ghost" onClick={() => void suggest("regenerate")} disabled={busy}>
              <RotateCcw aria-hidden="true" />
              {words.visuals.suggestAgain}
            </Button>
          ) : null}
        </div>
        {analysis ? (
          <p role="status" className="flex items-center gap-2 text-xs text-muted">
            {active ? <Spinner /> : null}
            {stageText(words, brollStage(analysis))}
            {analysis.status === "failed" && analysis.error_message ? ` — ${analysis.error_message}` : ""}
          </p>
        ) : (
          <p className="text-xs text-muted">
            {words.visuals.intro}
          </p>
        )}
        {note ? <p className="text-xs text-subtle">{note}</p> : null}
        {open.length ? (
          <ul className="space-y-2" aria-label={words.visuals.suggestedList}>
            {open.map((s) => (
              <SuggestionCard
                key={s.id}
                projectId={projectId}
                suggestion={s}
                used={elements.some((e) => fulfills(e, s))}
                matches={suggestionMatches(s, byId)}
                onUseMatch={(asset, scene) => placeAsset(asset, { suggestion: s, replace: null }, scene)}
                onUse={() => setChooser({ suggestion: s, replace: null })}
                onDismiss={() => void decide(s, "dismissed")}
                onSeek={() => {
                  if (video) video.currentTime = s.start;
                }}
                disabled={elements.length >= MAX_ELEMENTS}
              />
            ))}
          </ul>
        ) : null}
        {dismissed.length ? (
          <details className="text-xs text-muted">
            <summary className="inline-flex min-h-6 cursor-pointer items-center select-none text-subtle hover:text-foreground pointer-coarse:min-h-11">
              {words.visuals.dismissed(dismissed.length)}
            </summary>
            <ul className="mt-2 space-y-1.5">
              {dismissed.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate">
                    {formatSeconds(s.start)} · {s.query}
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => void decide(s, "suggested")}>
                    <Undo2 aria-hidden="true" />
                    {words.visuals.restore}
                  </Button>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
        {error ? <InlineAlert title={words.visuals.unavailable}>{error}</InlineAlert> : null}
      </div>

      {/* --- the creator's elements ------------------------------------------------------- */}
      {elements.length ? (
        <>
          <ul className="space-y-3" aria-label={words.visuals.inShort}>
            {elements.map((element) => (
              <ElementEditor
                key={element.key}
                projectId={projectId}
                element={element}
                asset={byId.get(element.asset_id)}
                duration={duration}
                overlap={overlaps.get(element.key) ?? null}
                selected={selected === element.key}
                onFocus={() => setSelected(element.key)}
                onChange={(next) => onChange(elements.map((e) => (e.key === element.key ? next : e)))}
                onRemove={() => onChange(elements.filter((e) => e.key !== element.key))}
                onReplace={() => setChooser({ suggestion: null, replace: element.key })}
                onPlayhead={playhead}
              />
            ))}
          </ul>
        </>
      ) : (
        <p className="text-xs text-subtle">
          {words.visuals.empty}
        </p>
      )}

      {/* A library sticker is added to the project and placed at the playhead as an overlay. */}
      <LibraryBrowser
        projectId={projectId}
        kinds={["sticker", "overlay"]}
        onAdded={(result) => {
          if (result.kind !== "visual") return;
          const asset = result.visual_asset;
          onUploaded(asset);
          if (elements.length >= MAX_ELEMENTS) return;
          const created = newElement(asset.id, asset, playhead(), duration, "overlay");
          // An animated effect fills the frame for as long as it plays; a sticker sits in a corner.
          const element = asset.kind === "video" ? { ...created, size: "full" as const, position: "center" as const } : created;
          onChange([...elements, element].sort((a, b) => a.start_seconds - b.start_seconds));
          setSelected(element.key);
        }}
      />

      <AssetChooser
        // Remounted on every open: the filter and search always start fresh.
        key={chooser ? "open" : "closed"}
        projectId={projectId}
        open={chooser !== null}
        initialFilter={chooserFilter(replacingMode)}
        hint={chooserOverlayHint(replacingMode) ? words.visuals.overlayHint : null}
        title={chooser?.suggestion ? words.visuals.chooseFor(chooser.suggestion.query) : words.visuals.choose}
        assets={assets}
        query={chooser?.suggestion?.query ?? null}
        matches={chooser?.suggestion ? suggestionMatches(chooser.suggestion, byId) : []}
        onPick={pick}
        onUploaded={onUploaded}
        onClose={() => setChooser(null)}
      />
    </section>
  );
}

type OfferedMatch = { asset: VisualAsset; match: BrollMatch };

/** The suggestion's offered assets that still exist here, with their tier (older answers without
 * details count as possible matches by name). */
function suggestionMatches(suggestion: BrollSuggestion, byId: Map<string, VisualAsset>): OfferedMatch[] {
  const details = new Map((suggestion.match_details ?? []).map((d) => [d.asset_id, d]));
  return suggestion.matches.flatMap((id) => {
    const asset = byId.get(id);
    if (!asset) return [];
    const match: BrollMatch = details.get(id) ?? { asset_id: id, strength: "possible", method: "metadata", best_frame_time: null };
    return [{ asset, match }];
  });
}

function SuggestionCard({
  projectId,
  suggestion,
  used,
  matches,
  onUseMatch,
  onUse,
  onDismiss,
  onSeek,
  disabled,
}: {
  projectId: string;
  suggestion: BrollSuggestion;
  /** A current visual element fulfils this suggestion (not "was once used"). */
  used: boolean;
  matches: OfferedMatch[];
  onUseMatch: (asset: VisualAsset, scene: number | null) => void;
  onUse: () => void;
  onDismiss: () => void;
  onSeek: () => void;
  disabled: boolean;
}) {
  const m = useMessages();
  const words = m.assets.visuals;
  return (
    <li className="rounded-control border border-border bg-surface px-3 py-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onSeek}
            className="tabular -my-1 py-1 text-caption text-subtle underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            {words.suggestedAt(formatSeconds(suggestion.start), formatSeconds(suggestion.end))}
          </button>
          <p className="mt-0.5 text-sm font-medium text-pretty text-foreground">{suggestion.query}</p>
          <p className="mt-0.5 text-xs text-pretty text-muted">{suggestion.reason}</p>
        </div>
        {used ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-1 text-caption font-medium text-emerald-200">
            <CheckCircle2 aria-hidden="true" className="size-3" />
            {words.used}
          </span>
        ) : null}
      </div>
      {matches.length && !used ? (
        <div className="mt-2">
          <p className="text-caption font-medium text-muted">{m.assets.search.bestMatches}</p>
          <ul className="mt-1 space-y-1.5" aria-label={words.bestMatchesFor(suggestion.query)}>
            {matches.map(({ asset, match }) => (
              <MatchRow
                key={asset.id}
                projectId={projectId}
                asset={asset}
                match={match}
                query={suggestion.query}
                disabled={disabled}
                onUse={() => onUseMatch(asset, match.best_frame_time)}
              />
            ))}
          </ul>
        </div>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" variant={used ? "ghost" : "secondary"} onClick={onUse} disabled={disabled}>
          <Plus aria-hidden="true" />
          {used ? words.useAnother : words.useAsset}
        </Button>
        <Button size="sm" variant="ghost" onClick={onDismiss} aria-label={words.dismissLabel(suggestion.query)}>
          <X aria-hidden="true" />
          {words.dismiss}
        </Button>
      </div>
    </li>
  );
}

/** One offered asset: thumbnail, tier, how it matched, a video's best scene; preview and use. */
function MatchRow({
  projectId,
  asset,
  match,
  query,
  disabled,
  onUse,
}: {
  projectId: string;
  asset: VisualAsset;
  match: BrollMatch;
  query: string;
  disabled: boolean;
  onUse: () => void;
}) {
  const m = useMessages();
  const words = m.assets.visuals;
  const [previewing, setPreviewing] = useState(false);
  const clock = asset.kind === "video" ? sceneClock(match.best_frame_time) : null;
  const scene = asset.kind === "video" ? bestSceneText(m.assets, match.best_frame_time) : null;
  return (
    <li className="flex items-center gap-2 rounded-md border border-border bg-surface-2 p-1.5">
      <button
        type="button"
        onClick={() => setPreviewing(true)}
        aria-label={clock ? words.previewAtScene(asset.display_name, clock) : words.preview(asset.display_name)}
        className={`size-10 shrink-0 overflow-hidden rounded focus-visible:outline-2 focus-visible:outline-accent ${asset.has_alpha ? "checkerboard" : "bg-black"}`}
      >
        {asset.has_thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element -- private, authenticated API image
          <img src={visualThumbnailUrl(projectId, asset.id)} alt="" className="size-full object-cover" />
        ) : null}
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-caption font-medium text-foreground" title={asset.display_name}>
          {asset.display_name}
        </p>
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-caption text-subtle">
          <span
            className={`rounded px-1.5 py-px font-medium ${
              match.strength === "strong" ? "bg-emerald-400/15 text-emerald-200" : "bg-white/[0.07] text-muted"
            }`}
          >
            {m.assets.search.strength[match.strength]}
          </span>
          <span className="min-w-0 text-pretty">{matchedBy(match.method) === "metadata" ? words.matchedByName : words.matchedVisually(query)}</span>
          {scene ? <span>· {scene}</span> : null}
        </p>
      </div>
      <Button size="sm" variant="secondary" onClick={onUse} disabled={disabled} aria-label={words.useHereLabel(asset.display_name)}>
        {words.use}
      </Button>
      {previewing ? (
        <MatchPreview
          projectId={projectId}
          asset={asset}
          scene={match.best_frame_time}
          onClose={() => setPreviewing(false)}
          onUse={() => {
            setPreviewing(false);
            onUse();
          }}
          disabled={disabled}
        />
      ) : null}
    </li>
  );
}

/** A quick look at an offered asset; a video opens at its matched scene. */
function MatchPreview({
  projectId,
  asset,
  scene,
  onClose,
  onUse,
  disabled,
}: {
  projectId: string;
  asset: VisualAsset;
  scene: number | null;
  onClose: () => void;
  onUse: () => void;
  disabled: boolean;
}) {
  const m = useMessages();
  const words = m.assets.visuals;
  const clock = asset.kind === "video" ? sceneClock(scene) : null;
  return (
    <Dialog
      open
      onClose={onClose}
      title={asset.display_name}
      description={clock ? words.openedAtScene(clock) : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {m.common.close}
          </Button>
          <Button onClick={onUse} disabled={disabled}>
            {words.useHere}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className={`flex max-h-[55dvh] items-center justify-center overflow-hidden rounded-block ${asset.has_alpha ? "checkerboard" : "bg-black"}`}>
          {asset.kind === "video" ? (
            <video
              src={visualContentUrl(projectId, asset.id)}
              controls
              muted
              playsInline
              preload="metadata"
              className="max-h-[55dvh] w-full object-contain"
              aria-label={m.assets.previewOf(asset.display_name)}
              onLoadedMetadata={(event) => {
                const player = event.currentTarget;
                if (scene != null && Number.isFinite(player.duration)) {
                  player.currentTime = Math.min(Math.max(0, scene), player.duration);
                }
              }}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- private, authenticated API image
            <img src={visualContentUrl(projectId, asset.id)} alt={m.assets.previewOf(asset.display_name)} className="max-h-[55dvh] w-auto object-contain" />
          )}
        </div>
      </div>
    </Dialog>
  );
}

const MODE_ICONS: Record<VisualMode, typeof Clapperboard> = { cutaway: Clapperboard, pip: PictureInPicture2, overlay: Layers };

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex w-full rounded-control border border-border bg-surface-2 p-0.5 sm:w-auto">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`h-8 flex-1 rounded-md px-2.5 text-caption font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent sm:flex-none ${
            value === option.value ? "bg-surface-3 text-foreground" : "text-muted hover:text-foreground"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function NumberField({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step = 0.1,
  suffix = "s",
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}) {
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);
  const shown = focused ? text : String(Math.round(value * 100) / 100);
  return (
    <div className="min-w-0 space-y-1">
      <label htmlFor={id} className="block text-caption font-medium text-muted">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={step}
          min={min}
          max={max}
          value={shown}
          onFocus={() => {
            setText(String(Math.round(value * 100) / 100));
            setFocused(true);
          }}
          onBlur={() => setFocused(false)}
          onChange={(event) => {
            setText(event.target.value);
            const next = Number(event.target.value);
            if (event.target.value !== "" && Number.isFinite(next)) onChange(next);
          }}
          className={`${field} tabular pe-7`}
        />
        <span aria-hidden="true" className="pointer-events-none absolute top-1/2 end-2.5 -translate-y-1/2 text-caption text-subtle">
          {suffix}
        </span>
      </div>
    </div>
  );
}

function ElementEditor({
  projectId,
  element,
  asset,
  duration,
  overlap,
  selected,
  onFocus,
  onChange,
  onRemove,
  onReplace,
  onPlayhead,
}: {
  projectId: string;
  element: VisualElementDraft;
  asset: VisualAsset | undefined;
  duration: number;
  overlap: OverlapProblem | null;
  selected: boolean;
  onFocus: () => void;
  onChange: (element: VisualElementDraft) => void;
  onRemove: () => void;
  onReplace: () => void;
  onPlayhead: () => number;
}) {
  const m = useMessages();
  const words = m.assets.visuals;
  const id = useId();
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (selected) revealInPanel(ref.current);
  }, [selected]);
  const set = (patch: Partial<VisualElementDraft>) => onChange({ ...element, ...patch });
  const problems = [...elementProblemKinds(element, asset, duration), ...(overlap ? [overlap] : [])].map((problem) =>
    visualProblemText(m.assets, problem),
  );
  const name = asset?.display_name ?? words.visual;
  if (!selected && problems.length === 0) {
    // Not being edited: one compact row (the timeline shows its timing); Edit opens it.
    return (
      <li ref={ref} className="flex items-center gap-3 rounded-block border border-border bg-surface-2/40 p-2.5">
        <span className={`flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md ${asset?.has_alpha ? "checkerboard" : "bg-black"}`}>
          {asset?.has_thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element -- private, authenticated API image
            <img src={visualThumbnailUrl(projectId, asset.id)} alt="" className="size-full object-contain" />
          ) : (
            <ImageIcon aria-hidden="true" className="size-4 text-subtle" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-foreground">{asset?.display_name ?? words.missing}</span>
          <span className="tabular block text-caption text-subtle">
            {words.modes[element.mode]} · {formatSeconds(element.start_seconds)}–{formatSeconds(element.end_seconds)}
          </span>
        </span>
        <Button variant="secondary" size="sm" onClick={onFocus} aria-label={words.editLabel(name)}>
          {words.edit}
        </Button>
        <Button variant="ghost" size="sm" className="px-2" onClick={onRemove} aria-label={words.removeLabel(name)}>
          <Trash2 aria-hidden="true" />
        </Button>
      </li>
    );
  }
  const isVideo = asset?.kind === "video";
  const positions: VisualPosition[] =
    element.mode === "overlay" ? ["top_left", "top_right", "center", "bottom_left", "bottom_right"] : ["top_left", "top_right", "bottom_left", "bottom_right"];

  return (
    <li
      ref={ref}
      onFocusCapture={onFocus}
      className={`space-y-3 rounded-block border bg-surface-2/40 p-3 transition-colors ${selected ? "border-accent/50" : "border-border"}`}
    >
      <div className="flex items-center gap-3">
        <span className={`flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md ${asset?.has_alpha ? "checkerboard" : "bg-black"}`}>
          {asset?.has_thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element -- private, authenticated API image
            <img src={visualThumbnailUrl(projectId, asset.id)} alt="" className="size-full object-contain" />
          ) : isVideo ? (
            <Film aria-hidden="true" className="size-4 text-subtle" />
          ) : (
            <ImageIcon aria-hidden="true" className="size-4 text-subtle" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground" title={asset?.display_name}>
            {asset?.display_name ?? words.missing}
          </p>
          <p className="tabular text-caption text-subtle">
            {words.modes[element.mode]} · {formatSeconds(element.start_seconds)}–{formatSeconds(element.end_seconds)}
            {isVideo && asset?.duration_seconds ? ` · ${words.videoLength(formatVisualDuration(asset.duration_seconds))}` : ""}
          </p>
        </div>
        <Button variant="ghost" size="sm" className="px-2" onClick={onReplace} aria-label={words.chooseAnother}>
          <RotateCcw aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="sm" className="px-2" onClick={onRemove} aria-label={words.removeLabel(name)}>
          <Trash2 aria-hidden="true" />
        </Button>
      </div>

      <fieldset className="space-y-1.5">
        <legend className="text-caption font-medium text-muted">{words.howItAppears}</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {VISUAL_MODES.map((mode) => {
            const Icon = MODE_ICONS[mode];
            const unavailable = mode === "overlay" && isVideo && !asset?.has_alpha;
            return (
              <label
                key={mode}
                className={`flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-control border px-1.5 py-2 text-center text-caption leading-tight has-[:checked]:border-accent/60 has-[:checked]:bg-accent/10 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                  unavailable ? "cursor-not-allowed border-border opacity-50" : "border-border hover:border-border-strong"
                }`}
                title={unavailable ? words.overlaysUseImages : words.modeHints[mode]}
              >
                <input
                  type="radio"
                  className="sr-only"
                  name={`${id}-mode`}
                  value={mode}
                  checked={element.mode === mode}
                  disabled={unavailable}
                  onChange={() => set({ mode })}
                  aria-describedby={`${id}-mode-${mode}`}
                />
                <Icon aria-hidden="true" className="size-4" />
                <span className="font-medium text-foreground">{words.modes[mode]}</span>
                <span id={`${id}-mode-${mode}`} className="sr-only">
                  {unavailable ? words.overlaysUseImages : words.modeHints[mode]}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <NumberField id={`${id}-start`} label={words.start} value={element.start_seconds} min={0} max={duration} onChange={(v) => set({ start_seconds: v })} />
        <NumberField id={`${id}-end`} label={words.end} value={element.end_seconds} min={0} max={duration} onChange={(v) => set({ end_seconds: v })} />
        <div className="col-span-2 flex items-end gap-2 sm:col-span-1">
          <p className="tabular pb-2 text-caption text-subtle">
            {words.lasts(Math.max(0, element.end_seconds - element.start_seconds).toFixed(1))}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            const start = Math.round(onPlayhead() * 100) / 100;
            const length = Math.max(0.5, element.end_seconds - element.start_seconds);
            set({ start_seconds: start, end_seconds: Math.min(duration, start + length) });
          }}
        >
          {words.startAtPlayhead}
        </Button>
      </div>

      {element.mode === "cutaway" ? (
        <Segmented
          label={words.fit}
          value={element.fit}
          options={[
            { value: "fill", label: words.fill },
            { value: "fit", label: words.fitBlurred },
          ]}
          onChange={(fit) => set({ fit })}
        />
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor={`${id}-position`} className="block text-caption font-medium text-muted">
              {words.position}
            </label>
            <select
              id={`${id}-position`}
              value={element.mode === "pip" && element.position === "center" ? "top_right" : element.position}
              onChange={(event) => set({ position: event.target.value as VisualPosition })}
              className={field}
            >
              {positions.map((p) => (
                <option key={p} value={p}>
                  {words.positions[p]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <span className="block text-caption font-medium text-muted">{words.size}</span>
            <Segmented
              label={words.size}
              value={element.size}
              options={[
                { value: "small", label: words.sizes.small },
                { value: "medium", label: words.sizes.medium },
                { value: "large", label: words.sizes.large },
                ...(element.mode === "overlay" ? [{ value: "full" as const, label: words.sizes.full }] : []),
              ]}
              onChange={(size) => set(size === "full" ? { size, position: "center" } : { size })}
            />
          </div>
        </div>
      )}

      {element.mode === "overlay" ? (
        <div className="space-y-1">
          <label htmlFor={`${id}-opacity`} className="flex justify-between text-caption font-medium text-muted">
            <span>{words.opacity}</span>
            <span className="tabular">{Math.round(element.opacity * 100)} %</span>
          </label>
          <input
            id={`${id}-opacity`}
            type="range"
            min={OPACITY_RANGE.min}
            max={OPACITY_RANGE.max}
            step={0.05}
            value={element.opacity}
            onChange={(event) => set({ opacity: Number(event.target.value) })}
            className="w-full accent-[var(--accent)]"
          />
        </div>
      ) : null}

      {isVideo ? (
        <div className="grid grid-cols-2 items-end gap-2">
          <NumberField
            id={`${id}-offset`}
            label={words.videoStartsAt}
            value={element.asset_offset_seconds}
            min={0}
            max={asset?.duration_seconds ?? undefined}
            onChange={(v) => set({ asset_offset_seconds: v })}
          />
          <label className="flex h-9 cursor-pointer items-center gap-2 text-caption text-foreground pointer-coarse:h-11">
            <input type="checkbox" checked={element.loop} onChange={(event) => set({ loop: event.target.checked })} className="size-4 accent-[var(--accent)]" />
            {words.loop}
          </label>
        </div>
      ) : null}

      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <span className="block text-caption font-medium text-muted">{words.transition}</span>
          <Segmented
            label={words.transition}
            value={element.transition}
            options={[
              { value: "none", label: words.cut },
              { value: "fade", label: words.fade },
            ]}
            onChange={(transition) => set({ transition })}
          />
        </div>
        {element.transition === "fade" ? (
          <div className="w-28">
            <NumberField
              id={`${id}-fade`}
              label={words.fadeLength}
              value={element.transition_seconds}
              min={FADE_RANGE.min}
              max={FADE_RANGE.max}
              step={0.05}
              onChange={(v) => set({ transition_seconds: v })}
            />
          </div>
        ) : null}
      </div>

      {problems.length ? (
        <ul role="alert" className="space-y-0.5 text-caption text-rose-300">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}
