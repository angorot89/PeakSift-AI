"use client";

import { Clapperboard, Film, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { clipContentUrl, type GeneratedClip } from "@/lib/clips";
import { formatDuration } from "@/lib/format";

/** The unedited source stays playable while the creator tries different plans. */
export function SourceClip({ clip }: { clip: GeneratedClip }) {
  const m = useMessages();
  const words = m.project.create;
  const [failed, setFailed] = useState(false);

  return (
    <figure className="min-w-0 overflow-hidden rounded-card border border-border bg-surface shadow-card">
      <figcaption className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm font-medium">
        <Film aria-hidden="true" className="size-4 text-accent-soft" />
        {m.project.moments.sourcePreview}
        <span className="tabular ms-auto text-xs text-muted">{formatDuration(clip.duration_seconds)}</span>
      </figcaption>
      <div className="grid aspect-video place-items-center bg-black text-white">
        {clip.status !== "ready" ? (
          <Clapperboard aria-hidden="true" className="size-6 text-subtle" />
        ) : failed ? (
          <div className="space-y-3 p-3 text-center">
            <p role="alert" className="text-sm text-white">{words.loadFailed}</p>
            <Button size="sm" variant="secondary" onClick={() => setFailed(false)}>
              <RotateCcw aria-hidden="true" />
              {m.common.tryAgain}
            </Button>
          </div>
        ) : (
          <video
            controls
            playsInline
            preload="metadata"
            src={`${clipContentUrl(clip.id)}#t=0.1`}
            className="aspect-video w-full min-w-0 object-contain"
            aria-label={words.previewOf(clip.title)}
            onError={() => setFailed(true)}
          />
        )}
      </div>
      <div className="space-y-1 p-4">
        <p className="text-sm font-semibold break-words"><bdi>{clip.title}</bdi></p>
        <p className="text-xs text-muted">{words.original}</p>
      </div>
    </figure>
  );
}
