"use client";

import { Play, Trash2 } from "lucide-react";
import { ControlGroup } from "@/components/app/editor/controls";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { MAX_TEASER_SECONDS, MIN_TEASER_SECONDS, teaserAt, teaserProblem, teaserSeconds, TEASER_LENGTHS, type Teaser } from "@/lib/teaser";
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
  const words = useMessages().editor.teaser;
  const length = teaser ? Math.round(teaserSeconds(teaser)) : 3;
  const problem = teaserProblem(teaser, clipSeconds);
  return (
    <ControlGroup legend={words.legend} hint={teaser ? words.hint(teaserSeconds(teaser)) : undefined}>
      <p className="text-caption text-pretty text-subtle">{words.intro}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => onChange(teaserAt(clipTime(), length, clipSeconds))}>
          {teaser ? words.useMomentInstead : words.useMoment}
        </Button>
        {teaser ? (
          <>
            <Button variant="ghost" size="sm" onClick={onPreview}>
              <Play aria-hidden="true" />
              {words.playFromStart}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
              <Trash2 aria-hidden="true" />
              {words.remove}
            </Button>
          </>
        ) : null}
      </div>
      {teaser ? (
        <div className="space-y-2">
          <p className="text-small text-muted tabular-nums">
            {words.plays(timecode(teaser.start), timecode(teaser.end))}
          </p>
          <SegmentedControl
            label={words.length}
            size="sm"
            options={TEASER_LENGTHS.map((s) => ({ value: String(s), label: `${s} s` }))}
            value={String(length)}
            onChange={(value) => onChange(teaserAt(teaser.start, Number(value), clipSeconds))}
          />
          {problem ? (
            <p className="text-caption text-danger" role="status">
              {problem === "length" ? words.problems.length(MIN_TEASER_SECONDS, MAX_TEASER_SECONDS) : words.problems[problem]}
            </p>
          ) : null}
        </div>
      ) : null}
    </ControlGroup>
  );
}
