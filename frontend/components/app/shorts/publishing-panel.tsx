"use client";

import { CheckCircle2, CirclePlay, ExternalLink, Link2, RotateCcw, Send } from "lucide-react";
import { useCallback, useState } from "react";
import { PublishBody } from "@/components/app/editor/publish-dialog";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { buttonClasses } from "@/components/ui/button-styles";
import { Dialog } from "@/components/ui/dialog";
import { FormError } from "@/components/ui/form-error";
import { InlineAlert } from "@/components/ui/inline-alert";
import { Panel } from "@/components/ui/panel";
import { ProgressBar, Spinner } from "@/components/ui/progress";
import { StatusPill } from "@/components/ui/status-pill";
import { errorMessage } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import {
  connectYouTube,
  getPublishJob,
  getPublishPanel,
  isActive,
  isFollowing,
  privacyLabel,
  type PublishJob,
  retryPublishJob,
} from "@/lib/publishing";
import { dayLabel, publishingView, type ShortDetail } from "@/lib/shorts";
import { useApi } from "@/lib/use-api";
import { usePolling } from "@/lib/use-polling";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-block border border-border bg-surface-2/60 px-3.5 py-2.5">
      <dt className="text-caption text-subtle">{label}</dt>
      <dd className="mt-0.5 text-sm break-words text-foreground">{children}</dd>
    </div>
  );
}

/**
 * The Short's publishing, in place: the YouTube connection, the real publishing state, the
 * reviewed title and visibility, and the one action that fits — Connect YouTube, Publish (review
 * → confirm in a dialog), Retry, Open on YouTube. Nothing publishes without the creator's click.
 */
export function PublishingPanel({ short, onChange }: { short: ShortDetail; onChange: () => void }) {
  const m = useMessages();
  const words = m.shorts;
  const w = words.publishing;
  const editId = short.edit_id;
  const loadPanel = useCallback(() => (editId ? getPublishPanel(editId) : Promise.resolve(null)), [editId]);
  const { data: panel, error: loadError, reload } = useApi(loadPanel);
  const [live, setLive] = useState<PublishJob | null>(null);
  const latest = panel?.jobs[0] ?? null;
  const job = live && latest && live.id === latest.id ? live : latest;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const following = Boolean(job && (isActive(job) || isFollowing(job)));
  const follow = useCallback(async () => {
    if (!job) return;
    const next = await getPublishJob(job.id);
    setLive(next);
    if (!(isActive(next) || isFollowing(next))) onChange(); // the Short's status changed too
  }, [job, onChange]);
  usePolling(following, follow, job?.id ?? null);

  if (short.kind !== "short" || !editId) return null;

  async function connect() {
    setBusy(true);
    setError(null);
    try {
      await connectYouTube(`/shorts/${short.id}`);
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }

  async function retry() {
    if (!job) return;
    setBusy(true);
    setError(null);
    try {
      setLive(await retryPublishJob(job.id));
      onChange();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  const view = panel ? publishingView(short, panel, job, words) : null;
  const status = view?.pill;
  return (
    <Panel
      id="publishing"
      title={w.title}
      description={view && (view.state === "not_published" || view.action === "connect") ? w.intro : undefined}
      status={status ? <StatusPill tone={status.tone}>{status.label}</StatusPill> : null}
    >
      {loadError ? (
        <InlineAlert
          title={w.loadFailed}
          action={
            <Button variant="secondary" size="sm" onClick={reload}>
              {m.common.tryAgain}
            </Button>
          }
        >
          {loadError}
        </InlineAlert>
      ) : !panel || !view ? (
        <p role="status" className="flex items-center gap-2 text-sm text-muted">
          <Spinner /> {w.loading}
        </p>
      ) : (
        <div className="space-y-4">
          <dl className="grid gap-2 sm:grid-cols-2">
            <Fact label="YouTube">{view.connection}</Fact>
            <Fact label={w.state}>
              <span role="status" className="inline-flex items-center gap-1.5">
                {following ? <Spinner /> : view.state === "published" || view.state === "on_youtube" ? <CheckCircle2 aria-hidden="true" className="size-4 text-emerald-300" /> : null}
                {view.stage}
              </span>
            </Fact>
            {job && view.showMetadata ? (
              <>
                <Fact label={w.titleLabel}>{job.title}</Fact>
                <Fact label={w.visibility}>{privacyLabel(job.privacy, m.publishing)}</Fact>
              </>
            ) : null}
          </dl>

          {job && job.status === "uploading" && job.bytes_total && !job.is_stale ? (
            <ProgressBar value={job.progress_percent} label={w.uploadedBytes(formatBytes(job.bytes_uploaded), formatBytes(job.bytes_total))} />
          ) : null}
          {following ? <p className="text-small text-muted">{w.canLeave}</p> : null}

          {view.state === "on_youtube" && job && !job.simulated ? (
            <p className="text-small text-muted">{w.uploadOnly}</p>
          ) : null}
          {job?.simulated && (view.state === "published" || view.state === "on_youtube") ? (
            <InlineAlert tone="info" title={w.simulatedTitle}>
              {w.simulatedText}
            </InlineAlert>
          ) : null}

          {view.state === "failed" || view.state === "stalled" ? (
            <InlineAlert
              tone={job?.status === "provider_failed" ? "danger" : "warning"}
              title={view.state === "stalled" ? w.stalledTitle : job?.status === "provider_failed" ? w.providerFailedTitle : w.failedTitle}
              action={
                job?.retryable ? (
                  <Button variant="secondary" onClick={retry} disabled={busy} data-publish-action>
                    <RotateCcw aria-hidden="true" />
                    {busy ? w.retrying : view.state === "stalled" ? w.resume : w.retry}
                  </Button>
                ) : null
              }
            >
              {job?.retryable ? w.retryResumes : w.publishAgainHint}
              {job?.error_message ? (
                <details className="mt-1.5">
                  <summary className="inline-flex cursor-pointer items-center text-small pointer-coarse:min-h-11 pointer-coarse:min-w-11">{w.errorDetails}</summary>
                  <p className="mt-1 text-small break-words">{job.error_message}</p>
                </details>
              ) : null}
            </InlineAlert>
          ) : null}

          {view.publishedOn ? (
            <p className="flex items-center gap-1.5 text-small text-muted">
              <CirclePlay aria-hidden="true" className="size-4 text-subtle" />
              {(view.publishedOn === "published" ? w.publishedOn : w.uploadedOn)(view.date ? dayLabel(view.date) : "").trim()}
            </p>
          ) : null}
          <FormError>{error}</FormError>
          <div className="flex flex-wrap gap-2 empty:hidden">
            {view.action === "connect" ? (
              <Button onClick={connect} disabled={busy} data-publish-action>
                <Link2 aria-hidden="true" />
                {busy ? w.openingGoogle : view.reconnect ? w.reconnectYouTube : w.connectYouTube}
              </Button>
            ) : null}
            {view.action === "publish" || view.action === "publish_again" ? (
              <Button onClick={() => setOpen(true)} aria-haspopup="dialog" variant={view.action === "publish" ? "primary" : "secondary"} data-publish-action>
                <Send aria-hidden="true" />
                {view.action === "publish" ? w.publish : w.publishAgain}
              </Button>
            ) : null}
            {job?.video_url && (view.state === "published" || view.state === "on_youtube") ? (
              <a href={job.video_url} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "md")}>
                <ExternalLink aria-hidden="true" />
                {w.openOnYouTube}
                <span className="sr-only">{w.newTab}</span>
              </a>
            ) : null}
          </div>

        </div>
      )}
      <Dialog
        open={open}
        onClose={() => {
          setOpen(false);
          reload();
          onChange();
        }}
        title={w.dialogTitle}
        description={short.title}
      >
        <PublishBody
          editId={editId}
          durationSeconds={short.duration_seconds}
          onClose={() => {
            setOpen(false);
            reload();
            onChange();
          }}
          returnTo={`/shorts/${short.id}`}
        />
      </Dialog>
    </Panel>
  );
}
