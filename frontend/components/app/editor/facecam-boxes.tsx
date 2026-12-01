"use client";

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ControlGroup } from "@/components/app/editor/controls";
import { Button } from "@/components/ui/button";
import {
  defaultRegions,
  maxWidth,
  moveBox,
  regionsProblem,
  resizeBox,
  type BoxName,
  type FacecamLayout,
  type Regions,
} from "@/lib/facecam";

const BOXES: { name: BoxName; label: string; tone: string }[] = [
  { name: "face", label: "Facecam", tone: "border-accent bg-accent/20 text-white" },
  { name: "main", label: "Game or screen", tone: "border-info bg-info/15 text-white" },
];

/**
 * Where the facecam and the main picture are on the source frame. Each box keeps its slot's
 * shape (so nothing is stretched); drag it, move it with the arrow keys (Shift: further) and
 * size it with its slider. The server checks the shapes again against the clip's real size.
 */
export function FacecamBoxes({
  layout,
  regions,
  onChange,
  sourceWidth,
  sourceHeight,
  clipSrc,
}: {
  layout: FacecamLayout;
  regions: Regions;
  onChange: (next: Regions) => void;
  sourceWidth: number;
  sourceHeight: number;
  clipSrc: string;
}) {
  const id = useId();
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ name: BoxName; x: number; y: number; start: Regions } | null>(null);
  const [active, setActive] = useState<BoxName>("face");
  const problem = regionsProblem(layout, regions, sourceWidth, sourceHeight);

  const set = (name: BoxName, box: Regions[BoxName]) => onChange({ ...regions, [name]: box });

  function onPointerDown(name: BoxName, event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    setActive(name);
    drag.current = { name, x: event.clientX, y: event.clientY, start: regions };
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    const rect = frame.current?.getBoundingClientRect();
    if (!d || !rect) return;
    const dx = (event.clientX - d.x) / rect.width;
    const dy = (event.clientY - d.y) / rect.height;
    onChange({ ...d.start, [d.name]: moveBox(d.start[d.name], dx, dy) });
  }
  function onPointerUp() {
    drag.current = null;
  }
  function onKeyDown(name: BoxName, event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    set(name, moveBox(regions[name], move[0], move[1]));
  }

  return (
    <ControlGroup legend="Facecam and game" hint={layout === "split" ? "Camera on top" : "Camera inset"}>
      <p className="text-caption text-pretty text-subtle">
        Drag each box over your camera and over the game or screen. Boxes keep their shape so nothing is stretched.
      </p>
      <div
        ref={frame}
        className="relative w-full overflow-hidden rounded-control border border-border bg-black"
        style={{ aspectRatio: `${sourceWidth} / ${sourceHeight}` }}
      >
        <video src={`${clipSrc}#t=1`} muted playsInline preload="metadata" aria-hidden="true" tabIndex={-1} className="absolute inset-0 size-full object-fill" />
        {BOXES.map(({ name, label, tone }) => {
          const box = regions[name];
          return (
            <div
              key={name}
              role="group"
              tabIndex={0}
              aria-label={`${label} box. Drag it, or use the arrow keys to move it.`}
              aria-describedby={`${id}-${name}-where`}
              onPointerDown={(event) => onPointerDown(name, event)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onKeyDown={(event) => onKeyDown(name, event)}
              onFocus={() => setActive(name)}
              className={`absolute cursor-move touch-none border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${tone} ${
                active === name ? "z-10 shadow-[0_0_0_9999px_rgb(0_0_0/0.35)]" : ""
              }`}
              style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }}
            >
              <span className="absolute top-0.5 left-0.5 rounded-sm bg-black/70 px-1 text-[10px] leading-4 font-medium">{label}</span>
              <span id={`${id}-${name}-where`} className="sr-only">
                {`At ${Math.round(box.x * 100)} % from the left and ${Math.round(box.y * 100)} % from the top, ${Math.round(box.w * 100)} % of the width.`}
              </span>
            </div>
          );
        })}
      </div>
      <div className="grid gap-3 min-[420px]:grid-cols-2">
        {BOXES.map(({ name, label }) => {
          const max = maxWidth(layout, name, sourceWidth, sourceHeight);
          const box = regions[name];
          return (
            <div key={name} className="space-y-1">
              <label htmlFor={`${id}-${name}-size`} className="flex items-baseline justify-between text-small text-muted">
                <span>{label} size</span>
                <span className="tabular-nums text-foreground">{Math.round(box.w * 100)} %</span>
              </label>
              <input
                id={`${id}-${name}-size`}
                type="range"
                min={0.05}
                max={Math.round(max * 1000) / 1000}
                step={0.005}
                value={Math.min(box.w, max)}
                onChange={(event) => set(name, resizeBox(layout, name, box, Number(event.target.value), sourceWidth, sourceHeight))}
                aria-valuetext={`${Math.round(box.w * 100)} percent of the width`}
                className="h-6 w-full cursor-pointer accent-[var(--accent)]"
              />
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {problem ? (
          <p className="text-caption text-danger" role="status">
            {problem}
          </p>
        ) : (
          <span />
        )}
        <Button variant="ghost" size="sm" onClick={() => onChange(defaultRegions(layout, sourceWidth, sourceHeight))}>
          Reset boxes
        </Button>
      </div>
    </ControlGroup>
  );
}
