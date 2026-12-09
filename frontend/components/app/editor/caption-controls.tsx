"use client";

import { useMessages } from "@/components/i18n/i18n-provider";
import { Switch } from "@/components/ui/switch";
import { AudioLines, CheckCircle2, Sparkles, Type } from "lucide-react";
import { useId } from "react";
import { PresetSample } from "@/components/app/editor/caption-layer";
import { ControlGroup, InlineCheck, OptionCard } from "@/components/app/editor/controls";
import { Button } from "@/components/ui/button";
import { InlineAlert } from "@/components/ui/inline-alert";
import { WorkingState } from "@/components/ui/progress";
import {
  isTrackActive,
  timingErrorKind,
  type CaptionStyles,
  type CaptionTiming,
  type CaptionTrack,
  type DynamicPreset,
  type HookPosition,
  type HookStyle,
} from "@/lib/captions";

/** Dynamic caption presets as visual cards (real radios): each shows its emphasised word. */
export function PresetCards({
  spec,
  value,
  onChange,
  name,
  disabled,
}: {
  spec: CaptionStyles;
  value: DynamicPreset;
  onChange: (v: DynamicPreset) => void;
  name: string;
  disabled: boolean;
}) {
  const words = useMessages().editor;
  const hints = words.captions.presets;
  return (
    <ControlGroup legend={words.captions.style} disabled={disabled}>
      <div className="grid grid-cols-2 gap-2">
        {spec.presets.map((preset) => (
          <OptionCard
            key={preset.name}
            name={name}
            value={preset.name}
            label={`${words.controls.optionLabel(preset.label, hints[preset.name])}${preset.needs_word_timing ? words.captions.needsWordSync : ""}${preset.available ? "" : words.captions.notAvailable}`}
            checked={value === preset.name}
            onChange={() => onChange(preset.name)}
            disabled={!preset.available}
            className="overflow-hidden"
            badge={false}
          >
            <span
              aria-hidden="true"
              className="flex h-[68px] items-center justify-center bg-[linear-gradient(135deg,#3f3f46,#1f1f23)] px-2"
            >
              <PresetSample spec={spec} preset={preset.name} />
            </span>
            <span className="px-2.5 py-2">
              <span className="flex items-center justify-between gap-1.5 text-small font-medium text-foreground">
                {preset.label}
                <InlineCheck on={value === preset.name} />
              </span>
              <span className="block text-caption leading-snug text-subtle">
                {preset.available ? hints[preset.name] : words.captions.notAvailableHint}
              </span>
              {preset.needs_word_timing ? (
                <span className="mt-1 inline-flex items-center gap-1 text-caption text-accent-soft">
                  <AudioLines aria-hidden="true" className="size-3" />
                  {words.captions.wordSync}
                </span>
              ) : null}
            </span>
          </OptionCard>
        ))}
      </div>
    </ControlGroup>
  );
}

/**
 * How captions are timed, in plain language. Word synced = real word timestamps from the
 * clip's audio; Phrase timed = transcript phrases, no per-word emphasis. Never switched
 * silently: the creator chooses, and the status says what will be rendered.
 */
export function CaptionTimingPanel({
  timing,
  onTimingChange,
  track,
  phraseAvailable,
  busy,
  error,
  onGenerate,
  onRetry,
}: {
  timing: CaptionTiming;
  onTimingChange: (t: CaptionTiming) => void;
  /** undefined = loading, null = never generated. */
  track: CaptionTrack | null | undefined;
  phraseAvailable: boolean;
  busy: boolean;
  error: string | null;
  onGenerate: () => void;
  onRetry: () => void;
}) {
  const name = useId();
  const words = useMessages().editor.timing;
  const running = !!track && isTrackActive(track.status) && !track.is_stale;
  const failed = !!track && (track.status === "failed" || (isTrackActive(track.status) && track.is_stale));
  const ready = track?.status === "completed";

  let status;
  if (timing === "phrase_fallback") {
    status = (
      <p className="flex items-start gap-2 text-xs text-muted">
        <Type aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        <span>
          <span className="font-medium text-foreground">{words.phraseTimedTitle}</span>
          {words.phraseTimedText}
        </span>
      </p>
    );
  } else if (track === undefined) {
    status = <WorkingState label={words.checking} />;
  } else if (ready && track.word_count === 0) {
    status = (
      <p className="flex items-start gap-2 text-xs text-muted" role="status">
        <Type aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        <span>
          <span className="font-medium text-foreground">{words.noWordsTitle}</span>
          {words.noWordsText}
        </span>
      </p>
    );
  } else if (ready) {
    status = (
      <p className="flex items-center gap-2 text-xs text-muted" role="status">
        <CheckCircle2 aria-hidden="true" className="size-3.5 shrink-0 text-success" />
        <span>
          <span className="font-medium text-foreground">{words.wordSynced}</span>
          {track.word_count != null ? words.wordsTimed(track.word_count) : null}
        </span>
      </p>
    );
  } else if (running) {
    status = (
      <WorkingState
        label={words.generating(words.stages[track.status])}
        progress={track.status === "queued" ? null : track.progress_percent}
        progressLabel={words.progress}
        detail={words.background}
      />
    );
  } else if (failed) {
    status = (
      <div className="space-y-2">
        <InlineAlert tone={track.status === "failed" ? "danger" : "warning"} title={track.status === "failed" ? words.failed : words.stalled}>
          {track.status === "failed" ? words.errors[timingErrorKind(track)] : words.stopped}
        </InlineAlert>
        <Button variant="secondary" className="w-full" onClick={onRetry} disabled={busy}>
          {busy ? words.retrying : words.retry}
        </Button>
      </div>
    );
  } else {
    status = (
      <div className="space-y-2.5">
        <p className="text-xs text-muted">{words.intro}</p>
        <Button className="w-full" onClick={onGenerate} disabled={busy}>
          <AudioLines aria-hidden="true" />
          {busy ? words.starting : words.generate}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 rounded-block border border-border bg-surface-2 p-3">
      <fieldset className="grid grid-cols-2 gap-1 rounded-control border border-border bg-surface p-0.5">
        <legend className="sr-only">{words.legend}</legend>
        {(
          [
            { value: "aligned_word", label: words.wordSynced },
            { value: "phrase_fallback", label: words.phraseTimed },
          ] as const
        ).map((option) => {
          const off = option.value === "phrase_fallback" && !phraseAvailable;
          return (
            <label
              key={option.value}
              className={`flex h-8 items-center justify-center rounded-md text-small font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                off ? "cursor-not-allowed opacity-40" : "cursor-pointer"
              } ${timing === option.value ? "bg-surface-3 text-foreground shadow-sm" : "text-muted hover:text-foreground"}`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={timing === option.value}
                disabled={off}
                onChange={() => onTimingChange(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          );
        })}
      </fieldset>
      {status}
      {error ? <InlineAlert title={words.couldNotStart}>{error}</InlineAlert> : null}
    </div>
  );
}

/** The optional opening hook: one short line, a style, a bounded duration and a safe position. */
export function HookPanel({
  spec,
  enabled,
  onEnabled,
  text,
  onText,
  style,
  onStyle,
  position,
  onPosition,
  duration,
  onDuration,
  captionPosition,
  emojiOmitted,
}: {
  spec: CaptionStyles;
  enabled: boolean;
  onEnabled: (v: boolean) => void;
  text: string;
  onText: (v: string) => void;
  style: HookStyle;
  onStyle: (v: HookStyle) => void;
  position: HookPosition;
  onPosition: (v: HookPosition) => void;
  duration: number;
  onDuration: (v: number) => void;
  /** Where captions are (null = off): the hook never shares their position. */
  captionPosition: string | null;
  emojiOmitted: boolean;
}) {
  const id = useId();
  const messages = useMessages().editor;
  const words = messages.hook;
  const length = [...text.trim()].length;
  const tooLong = length > spec.hook.max_chars;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-4 rounded-block border border-border bg-surface-2 px-3.5 py-3">
        <div className="min-w-0">
          <p id={`${id}-label`} className="flex items-center gap-1.5 text-sm font-medium text-foreground">
            <Sparkles aria-hidden="true" className="size-3.5 text-accent-soft" />
            {words.title}
          </p>
          <p id={`${id}-hint`} className="text-xs text-subtle">
            {words.hint}
          </p>
        </div>
        <Switch checked={enabled} onChange={onEnabled} labelledBy={`${id}-label`} describedBy={`${id}-hint`} />
      </div>
      {enabled ? (
        <div className="animate-fade-in space-y-3">
          <label className="block space-y-1.5">
            <span className="flex items-baseline justify-between text-sm font-medium text-foreground">
              {words.text}
              <span className={`tabular text-xs ${tooLong ? "text-danger" : "text-subtle"}`}>
                {length}/{spec.hook.max_chars}
              </span>
            </span>
            <input
              type="text"
              value={text}
              dir="auto"
              onChange={(e) => onText(e.target.value)}
              placeholder={words.placeholder}
              aria-invalid={tooLong || length === 0}
              aria-describedby={`${id}-text-hint`}
              className="h-10 w-full rounded-control border border-border bg-surface-2 px-3 text-sm text-foreground placeholder:text-subtle focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-accent/40"
            />
            <span id={`${id}-text-hint`} className="block text-caption text-subtle">
              {tooLong ? words.tooLong(spec.hook.max_chars) : length === 0 ? words.empty : emojiOmitted ? words.emojiOmitted : words.exact}
            </span>
          </label>
          <ControlGroup legend={words.style}>
            <div className="grid grid-cols-3 gap-2">
              {spec.hook.styles.map((look) => (
                <OptionCard
                  key={look.name}
                  name={`${id}-style`}
                  value={look.name}
                  label={look.label}
                  checked={style === look.name}
                  onChange={() => onStyle(look.name)}
                  className="items-center justify-center gap-1.5 px-2 py-2.5"
                  badge={false}
                >
                  <span
                    aria-hidden="true"
                    className="rounded-[3px] px-1.5 py-0.5 text-caption leading-none"
                    style={{
                      fontWeight: look.bold ? 700 : 400,
                      color: look.text,
                      background: look.box ? look.outline_colour : "transparent",
                      textShadow: look.box ? undefined : "0 0 2px #000, 0 0 2px #000",
                    }}
                  >
                    Aa
                  </span>
                  <span className="flex items-center gap-1 text-caption font-medium text-foreground">
                    {look.label}
                    <InlineCheck on={style === look.name} />
                  </span>
                </OptionCard>
              ))}
            </div>
          </ControlGroup>
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            <ControlGroup legend={words.position} hint={captionPosition === "top" || captionPosition === "center" ? words.notWhereCaptions : undefined}>
              <div className="grid grid-cols-2 gap-2">
                {(["top", "center"] as const).map((value) => (
                  <OptionCard
                    key={value}
                    name={`${id}-position`}
                    value={value}
                    label={messages.positions[value]}
                    checked={position === value}
                    onChange={() => onPosition(value)}
                    disabled={captionPosition === value}
                    className="flex-row items-center justify-center gap-1.5 px-2 py-2"
                    badge={false}
                  >
                    <span className="text-small font-medium text-foreground">{messages.positions[value]}</span>
                    <InlineCheck on={position === value} />
                  </OptionCard>
                ))}
              </div>
            </ControlGroup>
            <label className="block space-y-2">
              <span className="flex items-baseline justify-between text-sm font-medium text-foreground">
                {words.duration}
                <span className="tabular text-xs text-subtle">{duration.toFixed(1)} s</span>
              </span>
              <input
                type="range"
                min={spec.hook.min_seconds}
                max={spec.hook.max_seconds}
                step={0.5}
                value={duration}
                onChange={(e) => onDuration(Number(e.target.value))}
                aria-valuetext={words.seconds(duration.toFixed(1))}
                className="h-1.5 w-full cursor-pointer accent-[var(--accent)]"
              />
            </label>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** "Show safe area" — a real checkbox; the guide itself is labelled, never colour-only. */
export function SafeAreaToggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  const words = useMessages().editor.captions;
  return (
    <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-control border border-border bg-surface-2 px-2.5 text-small pointer-coarse:h-11 font-medium text-muted transition-colors hover:text-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-3.5 accent-[var(--accent)]" />
      {words.safeArea}
    </label>
  );
}
