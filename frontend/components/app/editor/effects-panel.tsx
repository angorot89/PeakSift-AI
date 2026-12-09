"use client";

import { Crosshair, Trash2, Zap, ZoomIn } from "lucide-react";
import { useId } from "react";
import { ControlGroup } from "@/components/app/editor/controls";
import { useMessages } from "@/components/i18n/i18n-provider";
import type { Messages } from "@/lib/i18n/en";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  effectName,
  effectProblem,
  MAX_EFFECTS,
  MAX_SHAKE_SECONDS,
  MIN_SHAKE_SECONDS,
  MIN_ZOOM_SECONDS,
  newEffect,
  ZOOM_LEVELS,
  type EffectItem,
  type EffectKind,
  type EffectProblem,
  type ShakeStrength,
  type ZoomStyle,
} from "@/lib/effects";
import { timecode, timeRange } from "@/lib/timeline";

/** An effect's problem in the interface language (the timeline says it too). */
export function effectProblemText(words: Messages["editor"]["effects"], problem: EffectProblem): string {
  const problems = words.problems;
  if (problem === "zoomTooShort") return problems.zoomTooShort(MIN_ZOOM_SECONDS);
  if (problem === "zoomLevel") return problems.zoomLevel(ZOOM_LEVELS.min.toFixed(1), ZOOM_LEVELS.max.toFixed(1));
  if (problem === "shakeLength") return problems.shakeLength(MIN_SHAKE_SECONDS, MAX_SHAKE_SECONDS);
  return problems[problem];
}

const STYLES: ZoomStyle[] = ["smooth", "punch"];
const STRENGTHS: ShakeStrength[] = ["light", "strong"];
// Where a zoom goes: a 3 × 3 grid of points on the frame (named by row, then column).
const POINTS = [0.2, 0.5, 0.8];
const POINT_NAMES = [
  ["topLeft", "top", "topRight"],
  ["left", "centre", "right"],
  ["bottomLeft", "bottom", "bottomRight"],
] as const;

const ADD: { kind: EffectKind; icon: typeof ZoomIn }[] = [
  { kind: "zoom", icon: ZoomIn },
  { kind: "flash", icon: Zap },
  { kind: "shake", icon: Crosshair },
];

/**
 * Effects: zooms, flashes and shakes on the Short's timeline. New effects start at the
 * playhead; timing is changed by dragging on the timeline (or with the keyboard there). The
 * picture moves under visuals, captions and the hook, as in the render.
 */
export function EffectsPanel({
  effects,
  onChange,
  duration,
  playhead,
  selectedKey,
  onSelect,
  onSeek,
}: {
  effects: EffectItem[];
  onChange: (next: EffectItem[]) => void;
  /** The Short's length (its own timeline, after Tighten). */
  duration: number;
  /** Where the playhead is on the Short's timeline (read when adding). */
  playhead: () => number;
  selectedKey: string | null;
  onSelect: (key: string) => void;
  onSeek: (shortTime: number) => void;
}) {
  const words = useMessages().editor.effects;
  const sorted = [...effects].sort((a, b) => a.start - b.start);
  const full = effects.length >= MAX_EFFECTS;

  function add(kind: EffectKind) {
    const effect = newEffect(kind, playhead(), duration);
    onChange([...effects, effect]);
    onSelect(effect.key);
  }
  const update = (key: string, patch: Partial<EffectItem>) => onChange(effects.map((e) => (e.key === key ? { ...e, ...patch } : e)));

  return (
    <ControlGroup legend={words.legend} hint={effects.length ? words.added(effects.length) : undefined}>
      <p className="text-caption text-pretty text-subtle">{words.intro}</p>
      <div className="flex flex-wrap gap-2">
        {ADD.map(({ kind, icon: Icon }) => (
          <Button key={kind} variant="secondary" size="sm" disabled={full} onClick={() => add(kind)}>
            <Icon aria-hidden="true" />
            {words.add[kind]}
          </Button>
        ))}
      </div>
      {full ? <p className="text-caption text-subtle">{words.max(MAX_EFFECTS)}</p> : null}
      {sorted.length ? (
        <ul className="space-y-2" aria-label={words.list}>
          {sorted.map((effect) => (
            <EffectRow
              key={effect.key}
              effect={effect}
              problem={effectProblem(effect, effects, duration)}
              selected={selectedKey === effect.key}
              onSelect={() => {
                onSelect(effect.key);
                onSeek(Math.max(0, effect.start - 0.3));
              }}
              onUpdate={(patch) => update(effect.key, patch)}
              onRemove={() => onChange(effects.filter((e) => e.key !== effect.key))}
            />
          ))}
        </ul>
      ) : null}
    </ControlGroup>
  );
}

function EffectRow({
  effect,
  problem,
  selected,
  onSelect,
  onUpdate,
  onRemove,
}: {
  effect: EffectItem;
  problem: EffectProblem | null;
  selected: boolean;
  onSelect: () => void;
  onUpdate: (patch: Partial<EffectItem>) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const words = useMessages().editor.effects;
  const name = effectName(effect, words.names);
  const problemText = problem ? effectProblemText(words, problem) : null;
  const when = effect.kind === "flash" ? timecode(effect.start) : timeRange(effect.start, effect.end);
  return (
    <li
      className={`rounded-control border p-3 transition-colors ${
        problem ? "border-danger/60 bg-danger/5" : selected ? "border-accent/60 bg-accent/5" : "border-border bg-surface-2"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onSelect}
          aria-current={selected ? "true" : undefined}
          className="min-h-11 min-w-0 flex-1 rounded-control text-start focus-visible:outline-2 focus-visible:outline-accent pointer-fine:min-h-8"
        >
          <span className="block truncate text-small font-medium text-foreground">{name}</span>
          <span className="block text-caption text-subtle tabular-nums">{when}</span>
        </button>
        <Button variant="ghost" size="sm" onClick={onRemove} aria-label={words.remove(name, when)}>
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
      {effect.kind === "zoom" ? (
        <div className="mt-3 space-y-3">
          <SegmentedControl
            label={words.zoomStyle}
            size="sm"
            options={STYLES.map((value) => ({ value, label: words.styles[value] }))}
            value={effect.style}
            onChange={(style) => onUpdate({ style })}
          />
          <div className="space-y-1">
            <label htmlFor={`${id}-level`} className="flex items-baseline justify-between text-small text-muted">
              <span>{words.zoom}</span>
              <span className="tabular-nums text-foreground">{effect.level.toFixed(1)}×</span>
            </label>
            <input
              id={`${id}-level`}
              type="range"
              min={ZOOM_LEVELS.min}
              max={ZOOM_LEVELS.max}
              step={0.1}
              value={effect.level}
              onChange={(e) => onUpdate({ level: Math.round(Number(e.target.value) * 10) / 10 })}
              aria-valuetext={words.times(effect.level.toFixed(1))}
              className="h-6 w-full cursor-pointer accent-[var(--accent)]"
            />
          </div>
          <div role="group" aria-label={words.towards} className="space-y-1">
            <p className="text-small text-muted">{words.towards}</p>
            <div className="grid w-28 grid-cols-3 gap-1 rounded-control border border-border bg-black/40 p-1 pointer-coarse:w-40">
              {POINTS.map((y, row) =>
                POINTS.map((x, column) => {
                  const on = Math.abs(effect.x - x) < 0.05 && Math.abs(effect.y - y) < 0.05;
                  return (
                    <button
                      key={`${row}-${column}`}
                      type="button"
                      aria-pressed={on}
                      aria-label={words.points[POINT_NAMES[row][column]]}
                      onClick={() => onUpdate({ x, y })}
                      className={`grid aspect-square place-items-center rounded-[6px] transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                        on ? "bg-accent-fill text-accent-ink" : "text-subtle hover:bg-surface-3"
                      }`}
                    >
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                    </button>
                  );
                }),
              )}
            </div>
          </div>
        </div>
      ) : null}
      {effect.kind === "shake" ? (
        <div className="mt-3">
          <SegmentedControl
            label={words.shakeStrength}
            size="sm"
            options={STRENGTHS.map((value) => ({ value, label: words.strengths[value] }))}
            value={effect.strength}
            onChange={(strength) => onUpdate({ strength })}
          />
        </div>
      ) : null}
      {problemText ? (
        <p className="mt-2 text-caption text-danger" role="status">
          {problemText}
        </p>
      ) : null}
    </li>
  );
}
