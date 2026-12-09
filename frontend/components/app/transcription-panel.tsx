"use client";

import { FileText } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TranscriptViewer } from "@/components/app/transcript-viewer";
import { useAuth } from "@/components/auth/auth-provider";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { InlineAlert } from "@/components/ui/inline-alert";
import { Panel } from "@/components/ui/panel";
import { WorkingState } from "@/components/ui/progress";
import { ApiError, errorMessage } from "@/lib/api";
import { currentFormatLocale } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages";
import {
  getTranscription,
  isActive,
  retryTranscription,
  startTranscription,
  type Transcription,
} from "@/lib/transcription";

const POLL_INTERVAL_MS = 4000;

type Props = {
  projectId: string;
  videoId: string;
  /** Lets the page share the transcription state with sibling sections (clip detection). */
  onTranscriptionChange?: (transcription: Transcription | null, loaded: boolean) => void;
};

function statusCopy(words: Messages["project"]["transcription"], transcription: Transcription): string {
  return words.statuses[transcription.status];
}

/** Start / status / retry / transcript for a ready video. Polls while a job is active. */
export function TranscriptionPanel({ projectId, videoId, onTranscriptionChange }: Props) {
  const m = useMessages();
  const words = m.project.transcription;
  const { setUser } = useAuth();
  const [transcription, setTranscription] = useState<Transcription | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    onTranscriptionChange?.(transcription, loaded);
  }, [transcription, loaded, onTranscriptionChange]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) setUser(null);
      return errorMessage(err);
    },
    [setUser],
  );

  const refresh = useCallback(() => {
    return getTranscription(projectId, videoId)
      .then((current) => {
        setTranscription(current);
        setLoadError(null);
        setLoaded(true);
      })
      .catch((err: unknown) => {
        setLoadError(handleError(err));
        setLoaded(true);
      });
  }, [projectId, videoId, handleError]);

  // Initial load.
  useEffect(() => {
    let cancelled = false;
    getTranscription(projectId, videoId)
      .then((current) => {
        if (cancelled) return;
        setTranscription(current);
        setLoaded(true);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(handleError(err));
        setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, videoId, handleError]);

  // Poll only while a job is in flight; the timer is cleared on unmount or completion.
  const active = transcription !== null && isActive(transcription.status);
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      void refresh();
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [active, refresh]);

  async function run(action: () => Promise<Transcription>) {
    setBusy(true);
    setActionError(null);
    try {
      setTranscription(await action());
    } catch (err) {
      setActionError(handleError(err));
    } finally {
      setBusy(false);
    }
  }


  let body: ReactNode;
  if (!loaded) {
    body = <LoadingState label={words.checking} />;
  } else if (loadError) {
    body = <ErrorState title={words.unavailable} message={loadError} onRetry={() => void refresh()} />;
  } else if (transcription === null) {
    body = (
      <EmptyState
        compact
        icon={FileText}
        title={words.emptyTitle}
        description={words.emptyText}
        action={
          <Button onClick={() => run(() => startTranscription(projectId, videoId))} disabled={busy}>
            <FileText aria-hidden="true" />
            {busy ? words.starting : words.start}
          </Button>
        }
      />
    );
  } else if (isActive(transcription.status) && transcription.is_stale) {
    body = (
      <InlineAlert
        tone="warning"
        title={words.stalled}
        action={
          <Button variant="secondary" size="sm" onClick={() => run(() => retryTranscription(projectId, videoId))} disabled={busy}>
            {busy ? words.restarting : words.retry}
          </Button>
        }
      >
        {words.stalledText}
      </InlineAlert>
    );
  } else if (isActive(transcription.status)) {
    body = (
      <WorkingState
        label={statusCopy(words, transcription)}
        progress={transcription.status === "transcribing" ? transcription.progress_percent : null}
        progressLabel={words.progress}
        detail={words.workingText}
      />
    );
  } else if (transcription.status === "failed") {
    body = (
      <InlineAlert
        title={words.statuses.failed}
        action={
          <Button variant="secondary" size="sm" onClick={() => run(() => retryTranscription(projectId, videoId))} disabled={busy}>
            {busy ? words.retrying : words.retry}
          </Button>
        }
      >
        {transcription.error_message ?? words.failedText}
      </InlineAlert>
    );
  } else {
    body = (
      <TranscriptViewer
        projectId={projectId}
        videoId={videoId}
        total={transcription.segment_count}
        footnote={words.footnote(transcription.provider, transcription.model)}
      />
    );
  }

  const description =
    transcription?.status === "completed"
      ? `${words.segments(transcription.segment_count)}${transcription.language ? ` · ${languageName(transcription.language)}` : ""}`
      : words.description;

  return (
    <Panel
      id="transcript"
      title={words.title}
      description={description}
      status={transcription ? <StatusBadge status={transcription.status} stale={isActive(transcription.status) && transcription.is_stale} /> : undefined}
    >
      {body}
      {actionError ? (
        <div className="mt-3">
          <FormError>{actionError}</FormError>
        </div>
      ) : null}
    </Panel>
  );
}

function languageName(code: string): string {
  try {
    const names = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames([currentFormatLocale()], { type: "language" }) : null;
    return names?.of(code) ?? code;
  } catch {
    return code;
  }
}
