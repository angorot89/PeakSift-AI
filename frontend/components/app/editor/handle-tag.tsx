"use client";

import { useId, useState } from "react";
import { ControlGroup } from "@/components/app/editor/controls";
import { useClipTime, useShortTime } from "@/components/app/editor/caption-layer";
import { inputClasses } from "@/components/ui/input-styles";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cleanHandle, handleProblem, handleSeconds, type HandleCorner, type HandleState, type HandleTiming } from "@/lib/handle";

const CORNERS: { value: HandleCorner; label: string }[] = [
  { value: "top_left", label: "Top left" },
  { value: "top_right", label: "Top right" },
  { value: "bottom_left", label: "Bottom left" },
  { value: "bottom_right", label: "Bottom right" },
];
const TIMINGS: { value: HandleTiming; label: string }[] = [
  { value: "opening", label: "First 3 s" },
  { value: "whole", label: "Whole Short" },
];

/** Brand → Handle tag: the creator's @handle as a small label in a corner. */
export function HandleTagPanel({ state, onChange }: { state: HandleState; onChange: (next: HandleState) => void }) {
  const id = useId();
  const problem = state.on ? handleProblem(state.text) : null;
  return (
    <ControlGroup legend="Handle tag" hint={state.on ? "On" : undefined}>
      <div className="flex items-center justify-between gap-3">
        <p id={`${id}-hint`} className="text-caption text-pretty text-subtle">
          Your @handle in a corner, so people know where to find you.
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={state.on}
          aria-label="Show the handle tag"
          aria-describedby={`${id}-hint`}
          onClick={() => onChange({ ...state, on: !state.on })}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent pointer-coarse:h-11 pointer-coarse:w-[4.25rem] ${
            state.on ? "border-accent bg-accent" : "border-border-strong bg-surface-3"
          }`}
        >
          <span
            aria-hidden="true"
            className={`inline-block size-4 rounded-full bg-white shadow transition-transform duration-150 pointer-coarse:size-7 ${
              state.on ? "translate-x-6 pointer-coarse:translate-x-[2.1rem]" : "translate-x-1"
            }`}
          />
        </button>
      </div>
      {state.on ? (
        <div className="space-y-3">
          <div className="space-y-1">
            <label htmlFor={`${id}-handle`} className="block text-small text-muted">
              Your handle
            </label>
            <div className="flex items-center gap-1">
              <span aria-hidden="true" className="text-muted">
                @
              </span>
              <input
                id={`${id}-handle`}
                className={inputClasses}
                value={state.text}
                placeholder="yourname"
                autoComplete="off"
                spellCheck={false}
                dir="auto"
                aria-invalid={problem ? true : undefined}
                aria-describedby={problem ? `${id}-problem` : undefined}
                onChange={(event) => onChange({ ...state, text: event.target.value })}
              />
            </div>
            {problem ? (
              <p id={`${id}-problem`} className="text-caption text-danger">
                {problem}
              </p>
            ) : null}
          </div>
          <div className="space-y-1">
            <p className="text-small text-muted">Corner</p>
            <SegmentedControl label="Handle corner" size="sm" options={CORNERS} value={state.corner} onChange={(corner) => onChange({ ...state, corner })} />
          </div>
          <SegmentedControl label="Show the handle" size="sm" options={TIMINGS} value={state.timing} onChange={(timing) => onChange({ ...state, timing })} />
        </div>
      ) : null}
    </ControlGroup>
  );
}

/** The tag in the preview, placed in the safe area like the render (a 40 px label at 1080 wide). */
export function HandleLayer({
  state,
  seconds,
  area,
}: {
  state: HandleState;
  /** The Short's length. */
  seconds: number;
  area: { top: number; bottom: number; left: number; right: number };
}) {
  const [visible, setVisible] = useState(true);
  const toShort = useShortTime();
  const until = handleSeconds(state.timing, seconds);
  useClipTime((t) => setVisible(toShort(t) < until));
  if (!state.on || handleProblem(state.text) || !visible) return null;
  const top = state.corner.startsWith("top");
  const left = state.corner.endsWith("left");
  const pad = (10 / 1920) * 100;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute rounded-[0.6cqw] bg-black/65 font-sans font-bold whitespace-nowrap text-white"
      style={{
        [top ? "top" : "bottom"]: `${(top ? area.top : area.bottom) * 100 + pad}%`,
        [left ? "left" : "right"]: `${(left ? area.left : area.right) * 100 + pad / 1.78}%`,
        fontSize: `${(40 / 1080) * 100}cqw`,
        padding: "0.4cqw 0.9cqw",
        lineHeight: 1.2,
      }}
      dir="auto"
    >
      @{cleanHandle(state.text)}
    </div>
  );
}
