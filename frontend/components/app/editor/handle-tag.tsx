"use client";

import { Switch } from "@/components/ui/switch";
import { useId, useState } from "react";
import { ControlGroup } from "@/components/app/editor/controls";
import { useMessages } from "@/components/i18n/i18n-provider";
import { useClipTime, useShortTime } from "@/components/app/editor/caption-layer";
import { inputClasses } from "@/components/ui/input-styles";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cleanHandle, handleProblem, handleSeconds, MAX_HANDLE_CHARS, OPENING_SECONDS, type HandleCorner, type HandleState, type HandleTiming } from "@/lib/handle";

const CORNERS: HandleCorner[] = ["top_left", "top_right", "bottom_left", "bottom_right"];
const TIMINGS: HandleTiming[] = ["opening", "whole"];

/** Brand → Handle tag: the creator's @handle as a small label in a corner. */
export function HandleTagPanel({ state, onChange }: { state: HandleState; onChange: (next: HandleState) => void }) {
  const id = useId();
  const words = useMessages().editor.handle;
  const problem = state.on ? handleProblem(state.text) : null;
  return (
    <ControlGroup legend={words.legend} hint={state.on ? words.on : undefined}>
      <div className="flex items-center justify-between gap-3">
        <p id={`${id}-hint`} className="text-caption text-pretty text-subtle">
          {words.intro}
        </p>
        <Switch checked={state.on} onChange={(on) => onChange({ ...state, on })} label={words.show} describedBy={`${id}-hint`} />
      </div>
      {state.on ? (
        <div className="space-y-3">
          <div className="space-y-1">
            <label htmlFor={`${id}-handle`} className="block text-small text-muted">
              {words.yours}
            </label>
            <div className="flex items-center gap-1">
              <span aria-hidden="true" className="text-muted">
                @
              </span>
              <input
                id={`${id}-handle`}
                className={inputClasses}
                value={state.text}
                placeholder={words.placeholder}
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
                {problem === "tooLong" ? words.problems.tooLong(MAX_HANDLE_CHARS) : words.problems[problem]}
              </p>
            ) : null}
          </div>
          <div className="space-y-1">
            <p className="text-small text-muted">{words.corner}</p>
            <SegmentedControl
              label={words.cornerLabel}
              size="sm"
              options={CORNERS.map((value) => ({ value, label: words.corners[value] }))}
              value={state.corner}
              onChange={(corner) => onChange({ ...state, corner })}
            />
          </div>
          <SegmentedControl
            label={words.when}
            size="sm"
            options={TIMINGS.map((value) => ({ value, label: value === "opening" ? words.opening(OPENING_SECONDS) : words.whole }))}
            value={state.timing}
            onChange={(timing) => onChange({ ...state, timing })}
          />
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
