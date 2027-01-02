"use client";

import { Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ShortTimeContext } from "@/components/app/editor/caption-layer";
import { PreviewControls } from "@/components/app/editor/preview-controls";
import { useMessages } from "@/components/i18n/i18n-provider";
import type { FoundClip } from "@/lib/find-clips";
import { highlightedWords, matchSummary, momentClock, spokenMatches } from "@/lib/find-clips-rules";
import { formatDuration, formatTimestamp, joinList } from "@/lib/format";
import { videoContentUrl } from "@/lib/videos";

function play(video: HTMLVideoElement | null, at?: number) {
  if (!video) return;
  if (at !== undefined) video.currentTime = at;
  void video.play().catch(() => {}); // A seek or a result change can interrupt playback.
}

/** Mounted for the selected result only. The video is the clock, including when seeking by line. */
export function FoundMoment({ found, videoId }: { found: FoundClip; videoId: string }) {
  const m = useMessages();
  const words = m.project.findClips;
  const { start, end, lines } = found;
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const clock = useMemo(() => momentClock(start, end), [start, end]);
  const match = matchSummary(spokenMatches(lines));
  const summary = !match ? "" : match.kind === "related"
    ? words.relatedHeard(joinList(match.related))
    : match.related.length
      ? words.heardAndRelated(joinList(match.matched), joinList(match.related))
      : words.heard(joinList(match.matched));

  // Only move the transcript pane. Scrolling the page here would pull people away from other results.
  useEffect(() => {
    const pane = list.current;
    const row = pane?.children[active] as HTMLElement | undefined;
    if (!pane || !row) return;
    if (row.offsetTop < pane.scrollTop || row.offsetTop + row.offsetHeight > pane.scrollTop + pane.clientHeight) {
      pane.scrollTop = row.offsetTop - (pane.clientHeight - row.offsetHeight) / 2;
    }
  }, [active]);

  function updateTime(element: HTMLVideoElement) {
    if (element.currentTime >= end) {
      element.pause();
      setActive(-1);
      return;
    }
    setActive(lines.findIndex((line) => line.start <= element.currentTime && element.currentTime < line.end));
  }

  return (
    <div className="overflow-hidden rounded-block border border-border bg-surface-2/60">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 text-small">
        <span className="tabular font-medium text-foreground" dir="ltr">
          {formatTimestamp(start)} – {formatTimestamp(end)} <span className="text-muted">· {formatDuration(found.duration)}</span>
        </span>
        <span dir="auto" className="min-w-0 break-words text-muted">{summary}</span>
      </div>
      <div className="grid min-w-0 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div ref={setStage} className="theme-dark flex min-w-0 flex-col justify-center bg-black fullscreen:h-full">
          {failed ? (
            <p className="p-6 text-center text-sm text-muted" role="alert">{words.previewFailed}</p>
          ) : (
            <>
              <button
                type="button"
                className="group relative block w-full min-w-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                aria-label={playing ? m.editor.preview.pause : m.editor.preview.play}
                onClick={() => playing ? video?.pause() : play(video)}
              >
                <video
                  ref={setVideo}
                  src={`${videoContentUrl(videoId)}#t=${start},${end}`}
                  playsInline
                  preload="metadata"
                  onLoadedMetadata={(event) => { event.currentTarget.currentTime = start; }}
                  onPlay={(event) => {
                    const el = event.currentTarget;
                    if (el.currentTime < start || el.currentTime >= end || el.ended) el.currentTime = start;
                    setPlaying(true);
                  }}
                  onPause={() => setPlaying(false)}
                  onSeeked={(event) => updateTime(event.currentTarget)}
                  onTimeUpdate={(event) => updateTime(event.currentTarget)}
                  onError={() => setFailed(true)}
                  className="aspect-video max-h-[calc(100dvh-4rem)] w-full object-contain"
                />
                {!playing ? (
                  <span className="absolute inset-0 grid place-items-center">
                    <span className="rounded-full border border-white/30 bg-black/60 p-3 text-white transition-colors group-hover:bg-accent-fill">
                      <Play aria-hidden="true" className="size-5 fill-current" />
                    </span>
                  </span>
                ) : null}
              </button>
              <ShortTimeContext.Provider value={clock}>
                <PreviewControls video={video} fullscreenTarget={stage} wide />
              </ShortTimeContext.Provider>
            </>
          )}
        </div>
        <div className="flex min-h-0 min-w-0 flex-col">
          <p className="px-3 py-2 text-caption font-medium text-muted">{words.playLine}</p>
          <div ref={list} className="relative h-44 min-h-0 overflow-y-auto overscroll-contain px-1.5 pb-1.5 lg:h-0 lg:flex-1">
            {lines.map((line, index) => (
              <button
                type="button"
                key={index}
                disabled={!video || failed}
                aria-current={active === index ? "true" : undefined}
                onClick={() => play(video, line.start)}
                className={`flex min-h-11 w-full items-start gap-3 rounded-control border-s-2 px-2 py-2 text-start text-sm leading-relaxed focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
                  active === index ? "border-accent bg-accent/15 text-foreground" : "border-transparent text-muted hover:bg-foreground/5"
                }`}
              >
                <span dir="ltr" className="tabular mt-0.5 shrink-0 text-caption">{formatTimestamp(line.start)}</span>
                <span dir="auto" className="min-w-0 break-words">
                  {highlightedWords(line).map(({ text, highlight }, i) =>
                    highlight ? <mark key={i} className="rounded bg-amber-300/20 px-0.5 font-semibold text-amber-200">{text}</mark> : text,
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
