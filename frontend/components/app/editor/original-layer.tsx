"use client";

import { Columns2 } from "lucide-react";
import { useContext, useEffect, useRef } from "react";
import { VideoClockContext } from "@/components/app/editor/caption-layer";
import { useMessages } from "@/components/i18n/i18n-provider";

/**
 * Before / after: the clip as it was filmed — the whole frame, no framing, captions, visuals or
 * effects — drawn over the preview at the moment the preview is showing. It follows the preview's
 * own video (muted; the preview keeps playing its sound), so comparing never moves the playhead.
 */
export function OriginalLayer({ clipSrc }: { clipSrc: string }) {
  const words = useMessages().editor.preview;
  const clock = useContext(VideoClockContext);
  const mirror = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const source = clock?.current;
    const copy = mirror.current;
    if (!source || !copy) return;
    const sync = () => {
      if (Math.abs(copy.currentTime - source.currentTime) > 0.2) copy.currentTime = source.currentTime;
    };
    const play = () => {
      sync();
      void copy.play().catch(() => {});
    };
    const pause = () => {
      copy.pause();
      sync();
    };
    sync();
    if (!source.paused) play();
    source.addEventListener("play", play);
    source.addEventListener("pause", pause);
    source.addEventListener("seeked", sync);
    source.addEventListener("timeupdate", sync);
    return () => {
      source.removeEventListener("play", play);
      source.removeEventListener("pause", pause);
      source.removeEventListener("seeked", sync);
      source.removeEventListener("timeupdate", sync);
    };
  }, [clock]);
  return (
    <div className="absolute inset-0 z-20 bg-black" role="img" aria-label={words.original}>
      <video ref={mirror} aria-hidden="true" tabIndex={-1} muted playsInline preload="auto" src={clipSrc} className="size-full object-contain" />
      <span className="absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-black/75 px-3 py-1 text-caption font-medium text-white ring-1 ring-white/20 backdrop-blur-sm">
        {words.originalBadge}
      </span>
    </div>
  );
}

/** The stage's "Original" switch (also the \ key): before / after without leaving the edit. */
export function CompareToggle({ on, onChange }: { on: boolean; onChange: (next: boolean) => void }) {
  const words = useMessages().editor.preview;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      title={words.compare}
      className={`inline-flex h-8 items-center gap-1.5 rounded-control border px-2.5 text-small font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:h-11 ${
        on ? "border-accent/60 bg-accent/15 text-foreground" : "border-border bg-surface-2 text-muted hover:text-foreground"
      }`}
    >
      <Columns2 aria-hidden="true" className="size-3.5" />
      {words.originalBadge}
    </button>
  );
}
