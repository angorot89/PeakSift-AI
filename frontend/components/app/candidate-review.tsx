"use client";

import { Bookmark, BookmarkCheck, ChevronDown, EyeOff, Play, Search, SearchX, Star, Undo2, X } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { IconButton } from "@/components/ui/icon-button";
import { FrameTag, VideoFrame } from "@/components/ui/video-frame";
import { BatchShorts } from "@/components/app/batch-shorts";
import { ClipRenderControls } from "@/components/app/clip-render-controls";
import { EmptyState, ErrorState } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/api";
import {
  CANDIDATE_PAGE_SIZE,
  decideCandidate,
  listCandidates,
  type CandidateCounts,
  type ClipCandidate,
  type DetectionRun,
} from "@/lib/clip-detection";
import type { GeneratedClip } from "@/lib/clips";
import { formatDuration, formatTimestamp } from "@/lib/format";
import { MOMENT_FILTERS, emptyMoments, momentCount, momentQuery, type MomentFilter } from "@/lib/moments";
import type { Preparation } from "@/lib/preparation-rules";
import { videoContentUrl } from "@/lib/videos";
import { momentCategory } from "@/lib/moments";
import { momentLabel } from "@/lib/workspace";

const DIMENSIONS: Array<keyof ClipCandidate["scores"]> = ["hook", "entertainment", "clarity", "payoff", "completeness"];

const LABEL_STYLES = {
  topPick: "bg-accent/15 text-accent-soft",
  strongMoment: "bg-sky-400/10 text-sky-200",
  worthReviewing: "bg-surface-3 text-muted",
} as const;

/** Plays only [start, end] of the owner-only source stream; pauses at the end. */
function ClipPreview({
  videoId,
  start,
  end,
  title,
}: {
  videoId: string;
  start: number;
  end: number;
  title: string;
}) {
  const words = useMessages().project.moments;
  const ref = useRef<HTMLVideoElement>(null);

  function clampToRange() {
    const video = ref.current;
    if (!video) return;
    if (video.currentTime >= end) {
      video.pause();
      if (video.currentTime > end) video.currentTime = end;
    } else if (video.currentTime < start - 0.5) {
      video.currentTime = start;
    }
  }

  return (
    <figure aria-label={words.sourcePreview}>
      {/* The media fragment makes the browser start at `start`; timeupdate stops at `end`. */}
      <video
        ref={ref}
        controls
        playsInline
        autoPlay
        preload="metadata"
        src={`${videoContentUrl(videoId)}#t=${start.toFixed(2)},${end.toFixed(2)}`}
        onLoadedMetadata={() => {
          if (ref.current && Math.abs(ref.current.currentTime - start) > 0.5) {
            ref.current.currentTime = start;
          }
        }}
        onPlay={(event) => {
          const video = event.currentTarget;
          if (video.currentTime >= end - 0.03 || video.currentTime < start) video.currentTime = start;
        }}
        onTimeUpdate={clampToRange}
        className="aspect-video w-full bg-black"
        aria-label={words.previewRange(title, formatTimestamp(start), formatTimestamp(end))}
      />
    </figure>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <li className="flex items-center gap-2 text-xs">
      <span className="w-24 shrink-0 text-muted">{label}</span>
      <span
        className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/10"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <span className="block h-full rounded-full bg-accent/85" style={{ width: `${value}%` }} />
      </span>
      <span className="tabular w-7 text-end text-muted">{value}</span>
    </li>
  );
}

function MomentCard({
  candidate,
  videoId,
  previewing,
  onPreview,
  busy,
  onDecide,
  clipControls,
}: {
  candidate: ClipCandidate;
  videoId: string;
  previewing: boolean;
  onPreview: () => void;
  busy: boolean;
  onDecide: (action: "save" | "dismiss" | "reset") => void;
  clipControls: (secondary: ReactNode) => ReactNode;
}) {
  const m = useMessages().project;
  const words = m.moments;
  const dismissed = candidate.decision === "dismissed";
  const saved = candidate.decision === "saved";
  const label = momentLabel(candidate.rank, candidate.overall_score);
  const searched = candidate.origin === "search";
  const times = (
    <p dir="ltr" className="tabular text-xs text-muted">
      <time dateTime={`PT${Math.floor(candidate.start)}S`}>{formatTimestamp(candidate.start)}</time>
      {" – "}
      <time dateTime={`PT${Math.floor(candidate.end)}S`}>{formatTimestamp(candidate.end)}</time>
      {dismissed ? <span className="text-subtle"> · {formatDuration(candidate.duration)}</span> : null}
    </p>
  );

  // A dismissed moment stays out of the way: one line and Restore.
  if (dismissed) {
    return (
      <li className="flex items-center justify-between gap-3 rounded-block border border-border px-4 py-3" aria-label={words.dismissedMoment(candidate.title)}>
        <div className="min-w-0">
          <p className="truncate text-sm text-muted">{candidate.title}</p>
          {times}
        </div>
        <Button variant="ghost" size="sm" onClick={() => onDecide("reset")} disabled={busy}>
          <Undo2 aria-hidden="true" />
          {words.restore}
        </Button>
      </li>
    );
  }

  const secondary = (
    <span className="ms-auto flex items-center gap-1">
      <IconButton
        size="sm"
        onClick={() => onDecide(saved ? "reset" : "save")}
        disabled={busy}
        aria-pressed={saved}
        title={saved ? words.saved : words.save}
        aria-label={saved ? words.saved : words.save}
      >
        {saved ? <BookmarkCheck aria-hidden="true" className="text-success" /> : <Bookmark aria-hidden="true" />}
      </IconButton>
      <IconButton size="sm" onClick={() => onDecide("dismiss")} disabled={busy} aria-label={words.dismiss} title={words.dismiss}>
        <EyeOff aria-hidden="true" />
      </IconButton>
    </span>
  );

  return (
    <li
      className={`flex min-w-0 flex-col rounded-card border bg-surface shadow-card transition-colors ${saved ? "border-success/40" : "border-border hover:border-border-strong"}`}
      aria-label={`${searched ? words.youAsked : m.momentLabels[label]}${words.labelSeparator}${candidate.title}`}
    >
      <div className="relative aspect-video overflow-hidden rounded-t-card bg-black">
        {previewing ? (
          <ClipPreview videoId={videoId} start={candidate.start} end={candidate.end} title={candidate.title} />
        ) : null}
        <button
          type="button"
          onClick={onPreview}
          aria-label={previewing ? words.closePreviewOf(candidate.title) : words.previewOf(candidate.title)}
          className={`group absolute flex items-center justify-center focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:rounded-[inherit] focus-visible:after:border-2 focus-visible:after:border-accent ${previewing
            ? "end-2 top-2 size-9 rounded-full bg-black/75 text-white hover:bg-black pointer-coarse:size-11"
            : "inset-0 w-full"}`}
        >
          {previewing ? <X aria-hidden="true" className="size-4" /> : (
            <VideoFrame src={videoContentUrl(videoId)} at={candidate.start + Math.min(0.5, candidate.duration / 2)} className="w-full">
              <span className="absolute inset-0 grid place-items-center transition-colors group-hover:bg-black/15">
                <span className="grid size-12 place-items-center rounded-full border border-white/30 bg-black/55 text-white shadow-lg backdrop-blur-md transition-transform motion-safe:group-hover:scale-110">
                  <Play aria-hidden="true" className="ms-0.5 size-5 fill-current" />
                </span>
              </span>
              <FrameTag className="end-3 bottom-3">{formatDuration(candidate.duration)}</FrameTag>
            </VideoFrame>
          )}
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {searched ? (
            // Find Clips: the creator asked for this moment. It is a search match, not a ranking.
            <span className="inline-flex items-center gap-1 rounded-md bg-violet/15 px-1.5 py-0.5 text-caption font-medium text-violet-200">
              <Search aria-hidden="true" className="size-3" />
              {words.youAsked}
            </span>
          ) : (
            <>
              <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-caption font-medium ${LABEL_STYLES[label]}`}>
                {label === "topPick" ? <Star aria-hidden="true" className="size-3" /> : null}
                {m.momentLabels[label]}
              </span>
              <span className="rounded-md bg-surface-3 px-1.5 py-0.5 text-caption font-medium text-muted">
                {m.categories[momentCategory(candidate.category)]}
              </span>
            </>
          )}
          <div className="ms-auto">{times}</div>
        </div>
        <div className="min-w-0">
          <h3 className="text-[1.125rem] leading-snug font-semibold tracking-tight text-balance break-words text-foreground">
            <bdi>{candidate.title}</bdi>
          </h3>
          <blockquote className="mt-2 border-s-2 border-accent/60 ps-3 text-sm leading-relaxed break-words text-muted">
            <bdi>{candidate.hook}</bdi>
          </blockquote>
          <details className="group mt-1">
            <summary className="inline-flex min-h-8 cursor-pointer pointer-coarse:min-h-11 list-none items-center gap-1 rounded text-xs text-accent-soft select-none hover:underline [&::-webkit-details-marker]:hidden">
              <ChevronDown aria-hidden="true" className="size-3.5 transition-transform group-open:rotate-180" />
              <span className="group-open:hidden">{words.details}</span>
              <span className="hidden group-open:inline">{words.less}</span>
            </summary>
            <div className="mt-2 animate-fade-in space-y-3 break-words">
              <p className="text-small text-pretty text-muted"><span className="text-subtle">{words.why}</span>{candidate.rationale}</p>
              {searched ? (
                <p className="text-xs text-subtle">{words.foundBySearch}</p>
              ) : (
                <>
                  <p className="text-xs text-subtle">{words.editorialScore(candidate.overall_score)}</p>
                  <ul className="grid gap-1.5" aria-label={words.scoreBreakdown}>
                    {DIMENSIONS.map((key) => (
                      <ScoreBar key={key} label={words.dimensions[key]} value={candidate.scores[key]} />
                    ))}
                  </ul>
                </>
              )}
              {candidate.transcript_excerpt ? (
                <blockquote dir="auto" className="rounded-control bg-surface-3/60 px-3 py-2 text-sm leading-relaxed break-words text-muted">
                  {candidate.transcript_excerpt}
                </blockquote>
              ) : null}
            </div>
          </details>
        </div>
        <div className="mt-auto">{clipControls(secondary)}</div>
      </div>
    </li>
  );
}

type Props = {
  projectId: string;
  videoId: string;
  run: DetectionRun;
  /** candidate_id → generated clip, owned by the workspace (null while loading). */
  clips: Map<string, GeneratedClip> | null;
  /** False when the listing failed: each card then fetches its own clip state. */
  clipsKnown: boolean;
  onClipChange: (clip: GeneratedClip) => void;
};

/** The moments of a completed search, best first: filter, page, preview, save/dismiss, create. */
export function CandidateReview({ projectId, videoId, run, clips, clipsKnown, onClipChange }: Props) {
  const m = useMessages();
  const words = m.project.moments;
  const [filter, setFilter] = useState<MomentFilter>("all");
  const [candidates, setCandidates] = useState<ClipCandidate[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<CandidateCounts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Preparation[]>([]);
  const byMoment = new Map(jobs.map((job) => [job.candidate_id, job]));
  const [previewId, setPreviewId] = useState<string | null>(null);
  const toast = useToast();

  const pageVersion = useRef(0);
  const query = momentQuery(filter);
  const { view, decision } = query;

  const load = useCallback(
    (offset: number) => {
      const request = ++pageVersion.current;
      setLoading(true);
      setError(null);
      return listCandidates(projectId, videoId, run.id, offset, CANDIDATE_PAGE_SIZE, decision, view)
        .then((page) => {
          if (request !== pageVersion.current) return;
          setCandidates((previous) => (offset === 0 ? page.candidates : [...previous, ...page.candidates]));
          setTotal(page.total);
          setCounts(page.counts);
          setLoading(false);
        })
        .catch((err: unknown) => {
          if (request !== pageVersion.current) return;
          setError(errorMessage(err));
          setLoading(false);
        });
    },
    [projectId, videoId, run.id, decision, view],
  );

  // First page whenever the run or the filter changes.
  useEffect(() => {
    let cancelled = false;
    listCandidates(projectId, videoId, run.id, 0, CANDIDATE_PAGE_SIZE, decision, view)
      .then((page) => {
        if (cancelled) return;
        setCandidates(page.candidates);
        setTotal(page.total);
        setCounts(page.counts);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(errorMessage(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, videoId, run.id, decision, view]);

  async function decide(candidate: ClipCandidate, action: "save" | "dismiss" | "reset") {
    setBusyId(candidate.id);
    setActionError(null);
    try {
      const updated = await decideCandidate(projectId, videoId, run.id, candidate.id, action);
      const before = candidate.decision;
      // A card leaves the list once it no longer belongs to the filter (e.g. dismissed from All).
      const belongs = (item: ClipCandidate) =>
        filter === "all" || filter === "top" ? item.decision !== "dismissed" : item.decision === filter;
      setCandidates((previous) => previous.map((item) => (item.id === updated.id ? updated : item)).filter(belongs));
      if (!belongs(updated)) {
        setTotal((t) => Math.max(0, t - 1));
        if (previewId === updated.id) setPreviewId(null);
      }
      setCounts((current) => (current ? recount(current, before, updated) : current));
      if (action === "dismiss") toast(words.dismissedToast);
      else if (action === "save") toast(words.savedToast);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  function changeFilter(next: MomentFilter) {
    if (next === filter || busyId) return;
    pageVersion.current++;
    setError(null);
    setActionError(null);
    setFilter(next);
    setPreviewId(null);
    setCandidates([]);
    setLoading(true);
  }

  const firstLoad = (loading && candidates.length === 0) || clips === null;
  const empty = counts ? emptyMoments(filter, counts) : null;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label={words.showMoments}
          size="sm"
          value={filter}
          onChange={changeFilter}
          options={MOMENT_FILTERS.map((value) => ({
            value,
            label: words.filters[value],
            disabled: !!busyId,
            count: counts ? momentCount(counts, value) : undefined,
          }))}
        />
        {run.transcript_current ? (
          <BatchShorts
            projectId={projectId}
            videoId={videoId}
            runId={run.id}
            candidates={candidates}
            jobs={jobs}
            setJobs={setJobs}
            onOpen={() => setPreviewId(null)}
            onClipChange={onClipChange}
          />
        ) : null}
      </div>

      {firstLoad ? (
        <div role="status" aria-label={words.loading} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((key) => <Skeleton key={key} className="aspect-square rounded-card" />)}
        </div>
      ) : error && candidates.length === 0 ? (
        <ErrorState title={words.loadFailed} message={error} onRetry={() => void load(0)} />
      ) : candidates.length === 0 && empty ? (
        <EmptyState
          compact
          icon={SearchX}
          title={words.empty[empty.kind].title}
          description={words.empty[empty.kind].text}
          action={
            empty.offer ? (
              <Button variant="secondary" size="sm" onClick={() => changeFilter(empty.offer!)}>
                {words.showFilter[empty.offer]}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ol className={filter === "dismissed" ? "space-y-2" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
          {candidates.map((candidate) => (
            <MomentCard
              key={candidate.id}
              candidate={candidate}
              videoId={videoId}
              previewing={previewId === candidate.id}
              onPreview={() => setPreviewId((id) => (id === candidate.id ? null : candidate.id))}
              busy={!!busyId || loading}
              onDecide={(action) => void decide(candidate, action)}
              clipControls={(secondary) => (
                <ClipRenderControls
                  key={clips.get(candidate.id)?.id ?? "new"}
                  projectId={projectId}
                  videoId={videoId}
                  runId={run.id}
                  candidate={candidate}
                  initialClip={clipsKnown ? (clips.get(candidate.id) ?? null) : undefined}
                  onChange={onClipChange}
                  secondary={secondary}
                  draft={byMoment.get(candidate.id)}
                />
              )}
            />
          ))}
        </ol>
      )}

      {error && candidates.length > 0 ? <ErrorState message={error} onRetry={() => void load(candidates.length)} /> : null}

      {!firstLoad && candidates.length < total ? (
        <div className="flex items-center justify-center gap-3">
          <p className="tabular text-xs text-subtle">{words.ofTotal(candidates.length, total)}</p>
          <Button variant="secondary" onClick={() => void load(candidates.length)} disabled={loading || !!busyId}>
            {loading ? words.loadingMore : words.showMore(Math.min(CANDIDATE_PAGE_SIZE, total - candidates.length))}
          </Button>
        </div>
      ) : null}

      <FormError>{actionError}</FormError>

      <p className="text-xs text-subtle">
        {words.footnote}
      </p>
    </div>
  );
}

/** The filter counts after one decision changed (the next page load brings the server's). */
function recount(counts: CandidateCounts, before: ClipCandidate["decision"], after: ClipCandidate): CandidateCounts {
  const next = { ...counts };
  const strong = after.rank === 1 || momentLabel(after.rank, after.overall_score) !== "worthReviewing";
  const move = (decision: ClipCandidate["decision"], by: number) => {
    if (decision === "dismissed") next.dismissed += by;
    else {
      next.active += by;
      if (strong) next.top += by;
    }
    if (decision === "saved") next.saved += by;
  };
  move(before, -1);
  move(after.decision, 1);
  return next;
}
