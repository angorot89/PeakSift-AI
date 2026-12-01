"use client";

import { Play, Trash2 } from "lucide-react";
import { ControlGroup } from "@/components/app/editor/controls";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { teaserAt, teaserProblem, teaserSeconds, TEASER_LENGTHS, type Teaser } from "@/lib/teaser";
import { timecode } from "@/lib/timeline";

/**
 * Opening → Play a moment first: a 1–5 s moment of the clip plays before the Short, as a teaser.
 * It is the start of the Short's timeline, so an opening hook sits over it.
 */
export function TeaserPanel({
  teaser,
  onChange,
  clipSeconds,
  clipTime,
  onPreview,
}: {
  teaser: Teaser | null;
  onChange: (next: Teaser | null) => void;
  clipSeconds: number;
  /** Where the preview is in the clip (read when choosing the moment). */
  clipTime: () => number;
  onPreview: () => void;
}) {
  const length = teaser ? Math.round(teaserSeconds(teaser)) : 3;
  const problem = teaserProblem(teaser, clipSeconds);
  return (
    <ControlGroup legend="Play a moment first" hint={teaser ? `${teaserSeconds(teaser)} s teaser` : undefined}>
      <p className="text-caption text-pretty text-subtle">
        Open with the best moment as a teaser, then the Short plays from the start. Find the moment in the preview, then use it.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => onChange(teaserAt(clipTime(), length, clipSeconds))}>
          {teaser ? "Use the preview's moment instead" : "Use the preview's moment"}
        </Button>
        {teaser ? (
          <>
            <Button variant="ghost" size="sm" onClick={onPreview}>
              <Play aria-hidden="true" />
              Play from the start
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
              <Trash2 aria-hidden="true" />
              Remove teaser
            </Button>
          </>
        ) : null}
      </div>
      {teaser ? (
        <div className="space-y-2">
          <p className="text-small text-muted tabular-nums">
            Plays {timecode(teaser.start)}–{timecode(teaser.end)} of the clip first.
          </p>
          <SegmentedControl
            label="Teaser length"
            size="sm"
            options={TEASER_LENGTHS.map((s) => ({ value: String(s), label: `${s} s` }))}
            value={String(length)}
            onChange={(value) => onChange(teaserAt(teaser.start, Number(value), clipSeconds))}
          />
          {problem ? (
            <p className="text-caption text-danger" role="status">
              {problem}
            </p>
          ) : null}
        </div>
      ) : null}
    </ControlGroup>
  );
}
