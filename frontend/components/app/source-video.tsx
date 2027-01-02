"use client";

import { Film, RefreshCw, Upload } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { CandidateReview } from "@/components/app/candidate-review";
import { ClipDetectionPanel } from "@/components/app/clip-detection-panel";
import { FindClips } from "@/components/app/find-clips";
import { GeneratedClipsPanel } from "@/components/app/generated-clips-panel";
import { EmptyState, ErrorState } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TranscriptionPanel } from "@/components/app/transcription-panel";
import { VideoUpload } from "@/components/app/video-upload";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { InlineAlert } from "@/components/ui/inline-alert";
import { MediaFrame } from "@/components/ui/media-frame";
import { Panel } from "@/components/ui/panel";
import { WorkingState } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBytes, formatDate, formatDuration, formatFps } from "@/lib/format";
import { listVideoClips, type GeneratedClip } from "@/lib/clips";
import { projectHref } from "@/lib/navigation";
import { getTranscription, isActive } from "@/lib/transcription";
import { useApi } from "@/lib/use-api";
import { POLL_INTERVAL_MS } from "@/lib/use-polling";
import { listProjectVideos, videoContentUrl, type Video } from "@/lib/videos";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-subtle">{label}</dt>
      <dd className="tabular mt-0.5 truncate text-sm font-medium text-foreground">{value}</dd>
    </div>
  );
}

function SourceDetails({ video }: { video: Video }) {
  const words = useMessages().project.source;
  const facts: Array<[string, string]> = [];
  if (video.duration_seconds != null) facts.push([words.duration, formatDuration(video.duration_seconds)]);
  if (video.width != null && video.height != null) facts.push([words.resolution, `${video.width} × ${video.height}`]);
  facts.push([words.fileSize, formatBytes(video.file_size)]);
  facts.push([words.uploaded, formatDate(video.created_at)]);

  const technical: Array<[string, string]> = [[words.fileType, video.content_type]];
  if (video.fps != null) technical.push([words.frameRate, formatFps(video.fps)]);
  if (video.video_codec) technical.push([words.videoCodec, video.video_codec]);
  if (video.audio_codec) technical.push([words.audioCodec, video.audio_codec]);

  return (
    <div className="min-w-0 space-y-5">
      <p className="text-sm font-medium break-all text-foreground">{video.original_filename}</p>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        {facts.map(([label, value]) => (
          <Fact key={label} label={label} value={value} />
        ))}
      </dl>
      <details className="group rounded-control border border-border">
        <summary className="flex min-h-8 cursor-pointer list-none items-center px-3 py-2 text-xs pointer-coarse:min-h-11 text-muted transition-colors select-none hover:text-foreground [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">{words.showTechnical}</span>
          <span className="hidden group-open:inline">{words.hideTechnical}</span>
        </summary>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border px-3 py-3">
          {technical.map(([label, value]) => (
            <Fact key={label} label={label} value={value} />
          ))}
        </dl>
      </details>
    </div>
  );
}

/** The project's current source video (the newest upload) and how to reload it. */
export function useLatestVideo(projectId: string) {
  const load = useCallback(() => listProjectVideos(projectId), [projectId]);
  const { data: videos, error, loading, reload } = useApi(load);
  const latest = videos?.[0] ?? null;
  return { latest, ready: latest?.status === "ready", error, loading, reload };
}

/** Source: the long recording (upload, replace, preview, details) and its transcript. */
export function SourceSection({ projectId }: { projectId: string }) {
  const words = useMessages().project.source;
  const { latest, error, loading, reload } = useLatestVideo(projectId);
  const [replacing, setReplacing] = useState(false);
  const ready = latest?.status === "ready" && !replacing;

  let body;
  if (loading) {
    body = (
      <div role="status" aria-label={words.loading} className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Skeleton className="aspect-video w-full rounded-block" />
        <div className="space-y-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-16 w-full" />
        </div>
      </div>
    );
  } else if (error) {
    body = <ErrorState title={words.loadFailed} message={error} onRetry={reload} />;
  } else if (!latest || replacing) {
    body = (
      <div className="space-y-4">
        {!latest ? (
          <p className="text-sm text-muted">{words.uploadFirst}</p>
        ) : null}
        <VideoUpload
          projectId={projectId}
          onUploaded={() => {
            setReplacing(false);
            reload();
          }}
          onCancel={latest ? () => setReplacing(false) : undefined}
        />
      </div>
    );
  } else if (latest.status === "failed") {
    body = (
      <InlineAlert
        title={words.unreadable}
        action={
          <Button variant="secondary" size="sm" onClick={() => setReplacing(true)}>
            <Upload aria-hidden="true" />
            {words.uploadDifferent}
          </Button>
        }
      >
        {latest.error_message ?? words.unreadableText}
      </InlineAlert>
    );
  } else if (latest.status !== "ready") {
    body = <WorkingState label={words.reading} detail={latest.original_filename} />;
  } else {
    body = (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <MediaFrame icon={Film} label={words.preview}>
          {/* The browser streams with Range requests and the session cookie (same-site). */}
          <video
            controls
            preload="metadata"
            src={`${videoContentUrl(latest.id)}#t=0.1`}
            className="aspect-video w-full bg-black"
            aria-label={words.previewOf(latest.original_filename)}
          />
        </MediaFrame>
        <SourceDetails video={latest} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Panel
        id="source"
        title={words.title}
        description={words.description}
        status={latest && !replacing ? <StatusBadge status={latest.status} /> : undefined}
        actions={
          latest && !replacing && latest.status === "ready" ? (
            <Button variant="ghost" size="sm" onClick={() => setReplacing(true)}>
              <RefreshCw aria-hidden="true" />
              {words.replace}
            </Button>
          ) : undefined
        }
      >
        {body}
      </Panel>
      {ready ? <TranscriptionPanel projectId={projectId} videoId={latest.id} /> : null}
    </div>
  );
}

/**
 * Clips: finding moments in the transcript, reviewing candidates, and the clips generated from
 * them. Owns the state they share (the transcription and candidate → clip).
 */
export function ClipsSection({ projectId }: { projectId: string }) {
  const m = useMessages().project;
  const words = m.clipsSection;
  const { latest, ready, error, loading, reload } = useLatestVideo(projectId);
  const videoId = ready && latest ? latest.id : null;
  const loadTranscript = useCallback(
    () => videoId ? getTranscription(projectId, videoId) : Promise.resolve(null),
    [projectId, videoId],
  );
  const { data: transcript, loading: checking, error: transcriptError, reload: checkAgain } = useApi(loadTranscript);
  // Quick Start may still be transcribing when the creator opens Moments. Keep the last
  // progress visible between requests and let ClipDetectionPanel take over once ready.
  useEffect(() => {
    if (checking || !transcript || transcript.is_stale || !isActive(transcript.status)) return;
    const timer = window.setTimeout(checkAgain, POLL_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [transcript, checking, checkAgain]);

  // candidate_id → clip, shared by the candidate cards and the Generated clips section.
  const [clips, setClips] = useState<Map<string, GeneratedClip> | null>(null);
  const [clipsKnown, setClipsKnown] = useState(false);
  useEffect(() => {
    if (!videoId) return;
    let cancelled = false;
    listVideoClips(projectId, videoId)
      .then((page) => {
        if (cancelled) return;
        setClips(new Map(page.clips.map((clip) => [clip.candidate_id, clip])));
        setClipsKnown(true);
      })
      .catch(() => {
        if (!cancelled) setClips(new Map()); // each card then fetches its own clip state
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, videoId]);
  const [momentsVersion, setMomentsVersion] = useState(0);
  const rememberClip = useCallback((clip: GeneratedClip) => {
    setClips((previous) => new Map(previous ?? []).set(clip.candidate_id, clip));
  }, []);

  if (loading) {
    return (
      <div role="status" aria-label={words.loading} className="space-y-4">
        <Skeleton className="h-40 w-full rounded-card" />
        <Skeleton className="h-64 w-full rounded-card" />
      </div>
    );
  }
  if (error) return <ErrorState title={words.loadFailed} message={error} onRetry={reload} />;
  if (!latest || !videoId) {
    return (
      <EmptyState
        icon={Film}
        title={latest ? words.preparing : words.addSource}
        description={words.emptyText}
        action={<ButtonLink href={projectHref(projectId, "source")}>{words.goToSource}</ButtonLink>}
      />
    );
  }
  if (transcriptError) {
    return <ErrorState title={m.transcription.unavailable} message={transcriptError} onRetry={checkAgain} />;
  }
  return (
    <div className="space-y-5">
      {transcript?.status === "completed" ? (
        <FindClips key={videoId} projectId={projectId} videoId={videoId} onKept={() => setMomentsVersion((version) => version + 1)} />
      ) : null}
      <ClipDetectionPanel
        // A kept search result is a new saved moment: reload the runs and their moments.
        key={momentsVersion}
        projectId={projectId}
        videoId={videoId}
        transcription={transcript}
        transcriptionLoaded={!!transcript || !checking}
        renderResults={(run) => (
          <CandidateReview
            key={run.id}
            projectId={projectId}
            videoId={videoId}
            run={run}
            clips={clips}
            clipsKnown={clipsKnown}
            onClipChange={rememberClip}
          />
        )}
      />
      <GeneratedClipsPanel projectId={projectId} clips={clips} />
    </div>
  );
}
