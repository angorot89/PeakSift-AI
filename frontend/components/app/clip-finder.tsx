"use client";

import { ArrowRight, ArrowUpRight, ChevronLeft, Film, Scissors, Search, SearchX, Upload } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { FindClips } from "@/components/app/find-clips";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { inputClasses } from "@/components/ui/input-styles";
import { FrameTag, VideoFrame } from "@/components/ui/video-frame";
import { getSearchWords } from "@/lib/find-clips";
import { FIND_CLIPS_HREF, projectHref } from "@/lib/navigation";
import { matchingRecordings, recordingHref, recordingState, selectedRecording, type Recording } from "@/lib/recordings";
import { useApi } from "@/lib/use-api";
import { POLL_INTERVAL_MS } from "@/lib/use-polling";
import { videoContentUrl } from "@/lib/videos";
import { clock, getRecordings } from "@/lib/workspace";

const PAGE_SIZE = 12;

function RecordingCard({ source }: { source: Recording }) {
  const { home, project } = useMessages();
  const state = recordingState(source);
  const ready = state === "ready";
  const status = {
    ready: home.finder.ready,
    silent: project.transcript.noSpeech,
    review: home.finder.review,
    short: home.finder.short,
    preparing: project.flow.details.preparingVideo,
    unreadable: project.source.unreadable,
    transcribing: project.flow.details.transcribing,
    missing: project.transcription.emptyTitle,
    failed: project.transcription.statuses.failed,
  }[state];
  return (
    <li className="min-w-0">
      <Link href={recordingHref(source)} prefetch={false}
        className="group block rounded-block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
        <VideoFrame
          src={source.video_status === "ready" ? videoContentUrl(source.video_id) : null}
          at={Math.min(3, (source.duration_seconds ?? 2) / 3)}
          hoverPlay
          className="w-full rounded-block"
        >
          {source.duration_seconds ? <FrameTag className="end-2 bottom-2">{clock(source.duration_seconds)}</FrameTag> : null}
        </VideoFrame>
        <span className="mt-2.5 flex items-center justify-between gap-2 text-lg font-bold tracking-tight group-hover:text-accent-soft">
          <bdi className="truncate">{source.project_name}</bdi>
          <ArrowUpRight aria-hidden="true" className="size-5 shrink-0 rtl:-scale-x-100" />
        </span>
        <bdi className="block truncate text-small text-subtle">{source.filename}</bdi>
        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-small font-medium">
          <span className={ready ? "inline-flex items-center gap-1.5 text-success" : "text-muted"}>
            {ready ? <Scissors aria-hidden="true" className="size-4" /> : null}
            {status}
          </span>
          {!ready ? (
            <span className="inline-flex items-center gap-1 text-accent-soft">
              {project.clipsSection.goToSource}
              <ArrowRight aria-hidden="true" className="size-3.5 rtl:rotate-180" />
            </span>
          ) : null}
        </span>
      </Link>
    </li>
  );
}

function RecordingLibrary({ sources, unavailable }: { sources: Recording[]; unavailable: boolean }) {
  const m = useMessages();
  const words = m.home.finder;
  const [query, setQuery] = useState("");
  const [readyOnly, setReadyOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const visible = matchingRecordings(sources, query, readyOnly);
  const ready = sources.filter((source) => recordingState(source) === "ready").length;
  const upload = <ButtonLink href="/home#start"><Upload aria-hidden="true" />{m.home.quickStart.uploadVideo}</ButtonLink>;

  return (
    <>
      <PageHeader size="hero" title={m.project.findClips.title} description={words.intro}
        back={{ href: "/home", label: m.shell.nav.home }} action={sources.length ? upload : null} />
      {unavailable ? <p role="status" className="mb-4 text-sm text-warning">{words.unavailable}</p> : null}
      {!sources.length ? (
        <EmptyState icon={Film} title={m.project.source.uploadFirst} description={m.home.quickStart.description} action={upload} />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-y border-border py-3">
            <div className="flex max-w-full flex-wrap items-center gap-1.5">
              {[false, true].map((only) => (
                <button type="button" key={String(only)} aria-pressed={readyOnly === only}
                  onClick={() => { setReadyOnly(only); setLimit(PAGE_SIZE); }}
                  className="inline-flex min-h-10 items-center gap-2 rounded-control px-3 text-sm font-semibold text-muted hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-accent aria-pressed:bg-foreground aria-pressed:text-background pointer-coarse:min-h-11">
                  {only ? words.ready : words.all}
                  <span className="tabular text-xs">{only ? ready : sources.length}</span>
                </button>
              ))}
            </div>
            <label className="relative w-full sm:w-80">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-subtle" />
              <input type="search" aria-label={words.filter} placeholder={words.filter} autoComplete="off"
                className={inputClasses + " bg-surface ps-10"} value={query}
                onChange={(event) => { setQuery(event.target.value); setLimit(PAGE_SIZE); }} />
            </label>
          </div>
          {visible.length ? (
            <ul className="grid grid-cols-1 gap-x-4 gap-y-7 min-[520px]:grid-cols-2 lg:grid-cols-3">
              {visible.slice(0, limit).map((source) => <RecordingCard key={source.video_id} source={source} />)}
            </ul>
          ) : (
            <EmptyState icon={SearchX} title={words.noResults} description={words.tryAgain}
              action={<Button variant="secondary" onClick={() => { setQuery(""); setReadyOnly(false); }}>{words.reset}</Button>} />
          )}
          {limit < visible.length ? (
            <Button variant="secondary" className="mt-6 w-full" onClick={() => setLimit(limit + PAGE_SIZE)}>{words.more}</Button>
          ) : null}
        </>
      )}
    </>
  );
}

function SearchRecording({ source }: { source: Recording }) {
  const m = useMessages();
  const { project_id: projectId, video_id: videoId } = source;
  const load = useCallback(() => getSearchWords(projectId, videoId), [projectId, videoId]);
  // Suggestions are optional. Manual search is available even if these fail or load slowly.
  const { data } = useApi(load);
  return (
    <>
      <header className="mb-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2">
          <Link href={FIND_CLIPS_HREF} className="inline-flex min-h-11 items-center gap-1 rounded-control text-sm text-muted hover:text-foreground">
            <ChevronLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
            {m.home.finder.change}
          </Link>
          <ButtonLink href={projectHref(projectId, "clips")} variant="secondary" size="sm">
            {m.project.frame.sectionNames.clips} <ArrowRight aria-hidden="true" className="rtl:rotate-180" />
          </ButtonLink>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight break-words sm:text-page"><bdi>{source.project_name}</bdi></h1>
        <bdi className="mt-1 block truncate text-sm text-subtle">{source.filename}</bdi>
      </header>
      <FindClips projectId={projectId} videoId={videoId} shortcuts={data ?? []}>
        <video
          controls playsInline preload="metadata"
          src={videoContentUrl(videoId) + "#t=0.1"}
          aria-label={m.project.source.previewOf(source.filename)}
          className="aspect-video w-full rounded-block bg-black object-contain"
        />
      </FindClips>
    </>
  );
}

export function ClipFinder() {
  const m = useMessages();
  const requested = useSearchParams().get("video");
  const { data, error, loading, reload } = useApi(getRecordings);
  const source = selectedRecording(data ?? [], requested);
  // Refresh while a recording in the picker is being prepared, never during a search.
  useEffect(() => {
    if (loading || source || !data?.some((item) => ["preparing", "transcribing"].includes(recordingState(item)))) return;
    const timer = window.setTimeout(reload, POLL_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [data, loading, reload, source]);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <LoadingState label={m.home.loading} />;
  return source
    ? <SearchRecording key={source.video_id} source={source} />
    : <RecordingLibrary sources={data} unavailable={!!requested} />;
}
