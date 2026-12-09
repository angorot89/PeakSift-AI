"use client";

import { CalendarClock, RotateCcw, Send } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useId, useState } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { ScheduledPost } from "@/components/app/schedule/scheduled-post";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { FormError } from "@/components/ui/form-error";
import { InlineAlert } from "@/components/ui/inline-alert";
import { inputClasses, textareaClasses } from "@/components/ui/input-styles";
import { Spinner } from "@/components/ui/progress";
import { errorMessage } from "@/lib/api";
import {
  INSTAGRAM_CAPTION_MAX,
  captionCounts,
  getInstagramPanel,
  instagramProblems,
  instagramStage,
  publishToInstagram,
} from "@/lib/instagram";
import { getPublishJob, isActive, isFollowing, retryPublishJob, type PublishJob, type PublishPanel } from "@/lib/publishing";
import { fromLocalInput, suggestedTime, timeProblem, toLocalInput } from "@/lib/schedule-rules";
import { usePolling } from "@/lib/use-polling";

const choice =
  "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-control border border-border px-3 text-sm has-[:checked]:border-accent/60 has-[:checked]:bg-accent/10";

/** The Instagram side of the publish dialog: connect, review the Reel, then its real state. */
export function InstagramPublish({
  editId,
  durationSeconds = null,
  initialWhen,
  onPosted,
}: {
  editId: string;
  durationSeconds?: number | null;
  initialWhen?: string;
  /** Called once with the new post when the creator publishes or schedules it. */
  onPosted?: (job: PublishJob) => void;
}) {
  const words = useMessages().publishing;
  const w = words.instagram;
  const [panel, setPanel] = useState<PublishPanel | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [job, setJob] = useState<PublishJob | null>(null);

  useEffect(() => {
    let cancelled = false;
    getInstagramPanel(editId)
      .then((data) => {
        if (cancelled) return;
        setPanel(data);
        const waiting = data.jobs.find((item) => item.status === "scheduled");
        const latest = data.jobs[0];
        if (waiting) setJob(waiting);
        else if (latest && (isActive(latest) || isFollowing(latest))) setJob(latest);
      })
      .catch((failure) => !cancelled && setLoadError(errorMessage(failure)));
    return () => {
      cancelled = true;
    };
  }, [editId]);

  if (loadError) return <InlineAlert title={w.unavailable}>{loadError}</InlineAlert>;
  if (!panel) {
    return (
      <div role="status" className="flex items-center gap-2 text-sm text-muted">
        <Spinner /> {words.loading}
      </div>
    );
  }
  if (!panel.connection || panel.connection.status !== "connected") {
    const reconnect = panel.connection?.status === "needs_reconnect";
    return (
      <InlineAlert
        tone="info"
        title={reconnect ? w.reconnectTitle : w.connectTitle}
        action={<ButtonLink href="/settings#instagram">{reconnect ? words.reconnectInSettings : words.connectInSettings}</ButtonLink>}
      >
        {reconnect ? w.reconnectText : w.connectText}
      </InlineAlert>
    );
  }
  if (!panel.edit_ready) {
    return (
      <InlineAlert tone="info" title={words.notRenderedTitle}>
        {words.notRenderedText}
      </InlineAlert>
    );
  }
  if (job?.status === "scheduled") {
    return (
      <div className="space-y-4">
        <ScheduledPost job={job} onChange={setJob} onCancelled={() => setJob(null)} />
        <p className="text-small text-muted">
          {w.scheduledNote}{" "}
          <Link href="/schedule" className="text-accent-soft underline underline-offset-2 hover:text-foreground">
            {words.openSchedule}
          </Link>
        </p>
      </div>
    );
  }
  if (job) return <InstagramJob job={job} onChange={setJob} onNew={() => setJob(null)} />;
  return (
    <ReelForm editId={editId} panel={panel} durationSeconds={durationSeconds} initialWhen={initialWhen}
      onPublished={(next) => {
        setJob(next);
        onPosted?.(next);
      }}
    />
  );
}

function ReelForm({
  editId,
  panel,
  durationSeconds,
  initialWhen,
  onPublished,
}: {
  editId: string;
  panel: PublishPanel;
  durationSeconds: number | null;
  initialWhen?: string;
  onPublished: (job: PublishJob) => void;
}) {
  const m = useMessages();
  const words = m.publishing;
  const w = words.instagram;
  const id = useId();
  const [caption, setCaption] = useState(panel.defaults.description);
  const [later, setLater] = useState(Boolean(initialWhen));
  const [when, setWhen] = useState(() => initialWhen ?? toLocalInput(suggestedTime(new Date())));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const problems = instagramProblems(caption, durationSeconds, words);
  const whenProblem = later ? timeProblem(when, new Date(), m.schedule) : null;
  const valid = Object.keys(problems).length === 0 && !whenProblem;
  const counts = captionCounts(caption, words);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      const scheduledAt = later ? fromLocalInput(when)?.toISOString() : undefined;
      onPublished(await publishToInstagram(editId, panel.defaults.title, caption.trim(), scheduledAt));
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {panel.connection?.account_title ? (
        <p className="text-sm text-muted">
          {words.postingAs}
          <span dir="auto" className="font-medium text-foreground">{panel.connection.account_title}</span>
        </p>
      ) : null}

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={`${id}-caption`} className="text-sm font-medium">
            {words.caption}
          </label>
          <span className={`tabular text-xs ${problems.caption ? "text-rose-300" : "text-subtle"}`}>
            {caption.trim().length} / {INSTAGRAM_CAPTION_MAX}
          </span>
        </div>
        <textarea
          id={`${id}-caption`}
          dir="auto"
          rows={4}
          value={caption}
          onChange={(event) => setCaption(event.target.value)}
          aria-invalid={problems.caption ? true : undefined}
          aria-describedby={`${id}-caption-hint`}
          className={textareaClasses}
        />
        <p id={`${id}-caption-hint`} className={`text-xs ${problems.caption ? "text-rose-300" : "text-muted"}`}>
          {problems.caption ?? (counts || w.captionHint)}
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{words.when}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {[false, true].map((value) => (
            <label key={String(value)} className={choice}>
              <input
                type="radio"
                name={`${id}-when`}
                checked={later === value}
                onChange={() => setLater(value)}
                className="accent-[var(--color-accent)]"
              />
              {value ? words.scheduleLater : words.postNow}
            </label>
          ))}
        </div>
        {later ? (
          <div className="space-y-1.5">
            <label htmlFor={`${id}-when-time`} className="block text-xs text-muted">
              {words.dateTime}
            </label>
            <input
              id={`${id}-when-time`}
              type="datetime-local"
              value={when}
              onChange={(event) => setWhen(event.target.value)}
              aria-invalid={whenProblem ? true : undefined}
              className={`${inputClasses} max-w-64`}
            />
            {whenProblem ? <p className="text-sm text-rose-300">{whenProblem}</p> : null}
          </div>
        ) : null}
      </fieldset>

      {problems.duration ? <InlineAlert title={w.badLengthTitle}>{problems.duration}</InlineAlert> : null}

      <InlineAlert tone="info" title={words.beforeYouPost}>
        {w.beforeStart}
        <strong className="font-medium text-foreground">{w.beforePublic}</strong>
        {w.beforeEnd}
      </InlineAlert>

      <FormError>{error}</FormError>
      <Button type="submit" disabled={!valid || busy} className="w-full sm:w-auto">
        {later ? <CalendarClock aria-hidden="true" /> : <Send aria-hidden="true" />}
        {busy ? (later ? words.scheduling : words.starting) : later ? w.schedule : w.post}
      </Button>
    </form>
  );
}

function InstagramJob({ job, onChange, onNew }: { job: PublishJob; onChange: (job: PublishJob) => void; onNew: () => void }) {
  const words = useMessages().publishing;
  const w = words.instagram;
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    try {
      onChange(await getPublishJob(job.id));
    } catch (failure) {
      setError(errorMessage(failure));
    }
  }, [job.id, onChange]);
  usePolling(isActive(job) || isFollowing(job), refresh, job.id);
  const stage = instagramStage(job, words);

  async function retry() {
    setRetrying(true);
    setError(null);
    try {
      onChange(await retryPublishJob(job.id));
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setRetrying(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2.5 text-sm text-foreground" role="status" aria-live="polite">
        {stage.tone === "working" ? <Spinner /> : null}
        <span className={stage.tone === "attention" ? "text-amber-200" : stage.tone === "done" ? "text-emerald-200" : ""}>
          {stage.label}
        </span>
      </p>
      {job.error_message && stage.tone === "attention" ? <InlineAlert title={words.whatHappened}>{job.error_message}</InlineAlert> : null}
      {job.status === "published" && job.simulated ? (
        <p className="text-small text-muted">{w.simulated}</p>
      ) : null}
      <FormError>{error}</FormError>
      <div className="flex flex-wrap gap-2">
        {job.retryable ? (
          <Button variant="secondary" onClick={retry} disabled={retrying}>
            <RotateCcw aria-hidden="true" />
            {retrying ? words.retrying : w.tryAgain}
          </Button>
        ) : null}
        {stage.tone !== "working" ? (
          <Button variant="ghost" onClick={onNew}>
            {w.postAgain}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
