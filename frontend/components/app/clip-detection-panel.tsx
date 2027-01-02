"use client";

import { RotateCcw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { useAuth } from "@/components/auth/auth-provider";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { FormError } from "@/components/ui/form-error";
import { InlineAlert } from "@/components/ui/inline-alert";
import { Panel } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkingState } from "@/components/ui/progress";
import { selectClasses } from "@/components/ui/select-styles";
import { ApiError, errorMessage } from "@/lib/api";
import {
  getRun,
  isDetectionActive,
  listProviders,
  listRuns,
  retryRun,
  startDetection,
  type DetectionRun,
  type ProviderOption,
} from "@/lib/clip-detection";
import { formatDate } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages";
import { projectHref } from "@/lib/navigation";
import { isActive, type Transcription } from "@/lib/transcription";

const POLL_INTERVAL_MS = 4000;

/** Words for each stage; progress is shown only when the backend reports a real value. */
function detectionStageLabel(words: Messages["project"]["detection"], run: DetectionRun): string {
  if (run.status === "analyzing" && run.windows_total) {
    return words.readingPart(Math.min(run.windows_done + 1, run.windows_total), run.windows_total);
  }
  return words.stages[run.status];
}
const HISTORY_SIZE = 10;

type Props = {
  projectId: string;
  videoId: string;
  /** The video's transcription as known by the page; null when none exists yet. */
  transcription: Transcription | null;
  transcriptionLoaded: boolean;
  /** Rendered below a completed run (the candidate review, added separately). */
  renderResults?: (run: DetectionRun) => ReactNode;
};

/** Provider + model choice from the server's allow-lists, then Start. */
function StartForm({
  providers,
  busy,
  onStart,
}: {
  providers: ProviderOption[];
  busy: boolean;
  onStart: (provider: string, model: string) => void;
}) {
  const words = useMessages().project.detection;
  const usable = providers.filter((p) => p.configured && p.available !== false);
  const [provider, setProvider] = useState<string>(() => usable[0]?.name ?? providers[0]?.name ?? "");
  const current = providers.find((p) => p.name === provider) ?? null;
  const [model, setModel] = useState<string>(() => current?.default_model ?? "");
  const canStart = !!current && current.configured && current.available !== false && !!model;

  function choose(name: string) {
    setProvider(name);
    setModel(providers.find((p) => p.name === name)?.default_model ?? "");
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (canStart) onStart(provider, model);
      }}
    >
      <p className="text-sm text-muted">
        {words.intro}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="clip-provider" className="block text-sm font-medium text-foreground">
            {words.service}
          </label>
          <select
            id="clip-provider"
            value={provider}
            onChange={(event) => choose(event.target.value)}
            disabled={busy}
            className={selectClasses}
          >
            {providers.map((p) => (
              <option key={p.name} value={p.name}>
                {p.label}
                {!p.configured || p.available === false ? words.unavailableSuffix : ""}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="clip-model" className="block text-sm font-medium text-foreground">
            {words.model}
          </label>
          <select
            id="clip-model"
            value={model}
            onChange={(event) => setModel(event.target.value)}
            disabled={busy || !current || current.models.length === 0}
            className={selectClasses}
          >
            {current && current.models.length > 0 ? (
              current.models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))
            ) : (
              <option value="">{words.noModels}</option>
            )}
          </select>
        </div>
      </div>
      {current && (!current.configured || current.available === false) ? (
        <p role="status" className="text-sm text-amber-200">
          {current.detail ?? words.serviceUnavailable}
        </p>
      ) : null}
      <div className="flex justify-end">
        <Button type="submit" disabled={busy || !canStart}>
          <Sparkles aria-hidden="true" />
          {busy ? words.starting : words.find}
        </Button>
      </div>
    </form>
  );
}

function RunProgress({ run }: { run: DetectionRun }) {
  const words = useMessages().project.detection;
  return (
    <WorkingState
      label={detectionStageLabel(words, run)}
      progress={run.progress_percent}
      progressLabel={words.progress}
      detail={words.workingText}
    />
  );
}

function RunHistory({
  runs,
  selectedId,
  onSelect,
}: {
  runs: DetectionRun[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const m = useMessages().project;
  if (runs.length < 2) return null;
  return (
    <details className="rounded-block border border-border">
      <summary className="flex min-h-11 cursor-pointer items-center px-4 py-2.5 text-sm text-muted transition-colors hover:text-foreground">
        {m.detection.earlier(runs.length)}
      </summary>
      <ul className="divide-y divide-border border-t border-border">
        {runs.map((run) => (
          <li key={run.id}>
            <button
              type="button"
              onClick={() => onSelect(run.id)}
              aria-current={run.id === selectedId ? "true" : undefined}
              className={`flex w-full flex-col gap-1 px-4 py-2.5 text-start text-sm hover:bg-white/[0.04] sm:flex-row sm:items-center sm:justify-between ${
                run.id === selectedId ? "bg-white/[0.04]" : ""
              }`}
            >
              <span className="min-w-0 truncate text-foreground">
                {run.model}
                <span className="text-muted"> · {formatDate(run.created_at)}</span>
              </span>
              <span className="flex items-center gap-2 text-muted">
                {run.status === "completed" ? m.momentCount(run.candidate_count) : null}
                <StatusBadge status={run.status} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** The AI Clip Detection section of a ready video. Polls only while a run is active. */
export function ClipDetectionPanel({
  projectId,
  videoId,
  transcription,
  transcriptionLoaded,
  renderResults,
}: Props) {
  const m = useMessages();
  const words = m.project.detection;
  const { setUser } = useAuth();
  const [providers, setProviders] = useState<ProviderOption[] | null>(null);
  const [runs, setRuns] = useState<DetectionRun[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [startingNew, setStartingNew] = useState(false);
  const [loadVersion, setLoadVersion] = useState(0);

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) setUser(null);
      return errorMessage(err);
    },
    [setUser],
  );

  const transcriptReady = transcription?.status === "completed";

  // Initial load: provider options (probed once) and the run history.
  useEffect(() => {
    if (!transcriptReady) return;
    let cancelled = false;
    Promise.all([listProviders(true), listRuns(projectId, videoId, HISTORY_SIZE)])
      .then(([options, page]) => {
        if (cancelled) return;
        setProviders(options);
        setRuns(page.runs);
        setSelectedId(page.runs[0]?.id ?? null);
        setLoadError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(handleError(err));
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, videoId, transcriptReady, handleError, loadVersion]);

  const selected = runs?.find((run) => run.id === selectedId) ?? null;

  const replaceRun = useCallback((updated: DetectionRun) => {
    setRuns((previous) => {
      if (!previous) return [updated];
      const exists = previous.some((run) => run.id === updated.id);
      return exists
        ? previous.map((run) => (run.id === updated.id ? updated : run))
        : [updated, ...previous].slice(0, HISTORY_SIZE);
    });
  }, []);

  // Poll the selected run while it is active; the timer is cleared on unmount/completion.
  const active = selected !== null && isDetectionActive(selected.status);
  useEffect(() => {
    if (!active || !selected) return;
    const runId = selected.id;
    const timer = window.setInterval(() => {
      getRun(projectId, videoId, runId)
        .then(replaceRun)
        .catch((err: unknown) => setActionError(handleError(err)));
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [active, selected, projectId, videoId, replaceRun, handleError]);

  async function run(action: () => Promise<DetectionRun>) {
    setBusy(true);
    setActionError(null);
    try {
      const updated = await action();
      replaceRun(updated);
      setSelectedId(updated.id);
      setStartingNew(false);
    } catch (err) {
      setActionError(handleError(err));
    } finally {
      setBusy(false);
    }
  }

  const start = (provider: string, model: string) =>
    run(() => startDetection(projectId, videoId, provider, model));


  let body: ReactNode;
  if (!transcriptionLoaded) {
    body = <LoadingState label={m.project.transcription.checking} />;
  } else if (transcription && isActive(transcription.status) && !transcription.is_stale) {
    const copy = m.project.transcription;
    body = (
      <WorkingState
        label={copy.statuses[transcription.status]}
        detail={copy.workingText}
        progress={transcription.progress_percent}
        progressLabel={copy.progress}
      />
    );
  } else if (!transcriptReady) {
    const copy = m.project.transcription;
    const failed = transcription?.status === "failed";
    body = (
      <EmptyState
        compact
        icon={Sparkles}
        title={failed ? copy.statuses.failed : transcription?.is_stale ? copy.stalled : words.waitingTitle}
        description={failed ? copy.failedText : transcription?.is_stale ? copy.stalledText : words.waitingText}
        action={<ButtonLink href={projectHref(projectId, "source")}>{m.project.clipsSection.goToSource}</ButtonLink>}
      />
    );
  } else if (loadError) {
    body = (
      <ErrorState
        title={words.unavailable}
        message={loadError}
        onRetry={() => {
          setLoadError(null);
          setLoadVersion((v) => v + 1);
        }}
      />
    );
  } else if (providers === null || runs === null) {
    body = (
      <div role="status" aria-label={words.loading} className="space-y-3">
        <Skeleton className="h-9 w-80 max-w-full rounded-control" />
        <Skeleton className="h-40 rounded-card" />
      </div>
    );
  } else if (selected === null || startingNew) {
    body = (
      <div className="space-y-4">
        <StartForm providers={providers} busy={busy} onStart={start} />
        {startingNew ? (
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => setStartingNew(false)} disabled={busy}>
              {words.backToResults}
            </Button>
          </div>
        ) : null}
      </div>
    );
  } else if (isDetectionActive(selected.status) && selected.is_stale) {
    body = (
      <InlineAlert
        tone="warning"
        title={words.stalled}
        action={
          <Button variant="secondary" size="sm" onClick={() => run(() => retryRun(projectId, videoId, selected.id))} disabled={busy}>
            {busy ? words.restarting : m.common.tryAgain}
          </Button>
        }
      >
        {words.stalledText}
      </InlineAlert>
    );
  } else if (isDetectionActive(selected.status)) {
    body = <RunProgress run={selected} />;
  } else if (selected.status === "failed") {
    body = (
      <InlineAlert
        title={words.stages.failed}
        action={
          <div className="flex flex-wrap gap-2">
            {selected.transcript_current !== false ? (
              <Button variant="secondary" size="sm" onClick={() => run(() => retryRun(projectId, videoId, selected.id))} disabled={busy}>
                {busy ? words.retrying : m.common.tryAgain}
              </Button>
            ) : null}
            <Button size="sm" onClick={() => setStartingNew(true)} disabled={busy}>
              {words.newSearch}
            </Button>
          </div>
        }
      >
        {selected.error_message ?? words.failedText}
      </InlineAlert>
    );
  } else {
    body = (
      <div className="space-y-4">
        {selected.transcript_current === false ? (
          <InlineAlert tone="warning" title={words.transcriptChanged}>
            {words.transcriptChangedText}
          </InlineAlert>
        ) : null}
        {renderResults ? renderResults(selected) : null}
      </div>
    );
  }

  const completed = selected && selected.status === "completed" && !startingNew ? selected : null;
  return (
    <Panel
      id="clips"
      flush={!!completed}
      title={words.title}
      description={
        completed
          ? (
            <>
              {words.found(completed.candidate_count)}
              {completed.completed_at ? <span className="max-sm:sr-only"> · {formatDate(completed.completed_at)}</span> : null}
            </>
          )
          : words.description
      }
      status={selected && !startingNew && !completed ? <StatusBadge status={selected.status} stale={isDetectionActive(selected.status) && selected.is_stale} /> : undefined}
      actions={
        completed ? (
          <Button variant="ghost" size="sm" onClick={() => setStartingNew(true)} disabled={busy}>
            <RotateCcw aria-hidden="true" />
            {words.findAgain}
          </Button>
        ) : undefined
      }
    >
      {body}

      {runs && runs.length > 1 ? (
        <div className="mt-5">
          <RunHistory
            runs={runs}
            selectedId={selectedId}
            onSelect={(id) => {
              setSelectedId(id);
              setStartingNew(false);
            }}
          />
        </div>
      ) : null}

      {actionError ? (
        <div className="mt-3">
          <FormError>{actionError}</FormError>
        </div>
      ) : null}
    </Panel>
  );
}
