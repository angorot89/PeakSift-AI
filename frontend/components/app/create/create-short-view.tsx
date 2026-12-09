"use client";

import { Clapperboard, Palette, Pencil, RotateCcw, Wand2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CreateSteps } from "@/components/app/create/create-steps";
import { EmptyState, ErrorState } from "@/components/app/states";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { InlineAlert } from "@/components/ui/inline-alert";
import { WorkingState } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { selectClasses } from "@/components/ui/select-styles";
import { errorMessage } from "@/lib/api";
import { listTemplates, type Template } from "@/lib/brand";
import { summary } from "@/lib/template-rules";
import { autoEditHref } from "@/lib/auto-edit";
import { clipContentUrl, clipErrorKind, isClipActive, retryClip, type GeneratedClip } from "@/lib/clips";
import { editorHref } from "@/lib/edits";
import { formatDuration } from "@/lib/format";
import { projectHref } from "@/lib/navigation";
import { loadProjectClip } from "@/lib/project-clip";
import { useApi } from "@/lib/use-api";
import { usePolling } from "@/lib/use-polling";

function Choice({
  href,
  icon: Icon,
  title,
  description,
  recommended,
  disabled,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  recommended?: boolean;
  disabled: boolean;
}) {
  const words = useMessages().project.create;
  const body = (
    <>
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-block ${recommended ? "bg-accent/15 text-accent-soft" : "bg-surface-3 text-muted"}`}>
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2 text-title">
          {title}
          {recommended ? (
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-caption font-medium text-accent-soft">{words.recommended}</span>
          ) : null}
        </span>
        <span className="mt-1 block text-sm text-pretty text-muted">{description}</span>
      </span>
    </>
  );
  const shape = `flex h-full gap-4 rounded-card border p-5 text-start ${
    recommended ? "border-accent/50 bg-accent/[0.05]" : "border-border bg-surface"
  }`;
  if (disabled) {
    return (
      <div aria-disabled="true" className={`${shape} opacity-60`}>
        {body}
      </div>
    );
  }
  return (
    <Link
      href={href}
      className={`${shape} transition-colors hover:border-accent/70 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
    >
      {body}
    </Link>
  );
}

/**
 * /projects/[id]/clips/[clipId]/create — the start of making a Short: the clip (prepared if it is
 * still rendering), then Auto Edit (recommended) or starting by hand.
 */
export function CreateShortView() {
  const m = useMessages();
  const words = m.project.create;
  const { id, clipId } = useParams<{ id: string; clipId: string }>();
  const load = useCallback(() => loadProjectClip(id, clipId), [id, clipId]);
  const { data, error, loading, reload } = useApi(load);
  // The latest polled or retried state of the clip, once there is one.
  const [clip, setClip] = useState<GeneratedClip | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  // V1.7: the template a new Short starts from — the creator's default, changeable here.
  const [templates, setTemplates] = useState<Template[] | null>(null);
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [changing, setChanging] = useState(false);
  useEffect(() => {
    let cancelled = false;
    listTemplates()
      .then((list) => {
        if (cancelled) return;
        setTemplates(list);
        setTemplateId(list.find((t) => t.is_default)?.id ?? null);
      })
      .catch(() => !cancelled && setTemplates([])); // Auto Edit works without templates
    return () => {
      cancelled = true;
    };
  }, []);
  const chosen = templates?.find((t) => t.id === templateId) ?? null;
  const current = clip ?? data?.clip ?? null;
  const preparing = !!current && isClipActive(current.status) && !current.is_stale;
  usePolling(preparing, async () => setClip((await loadProjectClip(id, clipId)).clip), clipId);

  async function retry() {
    if (!current) return;
    setBusy(true);
    setActionError(null);
    try {
      setClip(await retryClip(id, current.video_id, current.run_id, current.candidate_id));
    } catch (failure) {
      setActionError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  if (loading && !current) {
    return (
      <div role="status" aria-label={words.loading} className="space-y-4">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-64 rounded-card" />
      </div>
    );
  }
  if (error || !current) {
    const notFound = error === "Clip not found" || error === "Project not found";
    return notFound ? (
      <EmptyState
        icon={Clapperboard}
        title={words.notFound}
        description={words.notFoundText}
        action={<Link href={projectHref(id, "clips")} className="text-sm text-accent-soft hover:underline">{words.backToClips}</Link>}
      />
    ) : (
      <ErrorState title={words.loadFailed} message={error ?? words.tryAgainText} onRetry={reload} />
    );
  }

  const ready = current.status === "ready";
  const failed = current.status === "failed" || current.is_stale;
  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <CreateSteps current={0} />
        <div>
          <h1 className="text-page text-balance">{words.title}</h1>
          <p className="mt-1 text-sm text-muted">
            <span className="text-foreground">{current.title}</span>
            <span className="tabular"> · {formatDuration(current.duration_seconds)}</span>
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <section aria-labelledby="start-heading" className="min-w-0 space-y-4">
          <h2 id="start-heading" className="text-section">{words.howStart}</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <Choice
              href={`${autoEditHref(id, current.id)}?new=1&template=${chosen?.id ?? "none"}`}
              icon={Wand2}
              title={words.autoEdit}
              recommended
              disabled={!ready}
              description={chosen ? words.autoEditTemplate(chosen.name) : words.autoEditText}
            />
            <Choice
              href={editorHref(id, current.id)}
              icon={Pencil}
              title={words.manual}
              disabled={!ready}
              description={words.manualText}
            />
          </div>
          {templates && templates.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-block border border-border bg-surface px-4 py-3 text-sm">
              <Palette aria-hidden="true" className="size-4 shrink-0 text-accent-soft" />
              {changing ? (
                <>
                  <label htmlFor="start-template" className="text-muted">
                    {words.startFrom}
                  </label>
                  <select
                    id="start-template"
                    value={templateId ?? "none"}
                    onChange={(e) => {
                      setTemplateId(e.target.value === "none" ? null : e.target.value);
                      setChanging(false);
                    }}
                    className={`${selectClasses} w-full sm:w-72`}
                  >
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                        {t.is_default ? words.defaultSuffix : ""}
                      </option>
                    ))}
                    <option value="none">{words.noTemplate}</option>
                  </select>
                </>
              ) : (
                <>
                  <span className="min-w-0 flex-1 text-muted">
                    {words.using} <span className="font-medium text-foreground">{chosen ? chosen.name : words.noTemplate}</span>
                    {chosen ? <span className="block text-caption text-subtle">{summary(chosen.config, Boolean(chosen.brand?.has_logo), m.brand)}</span> : null}
                  </span>
                  <Button size="sm" variant="ghost" onClick={() => setChanging(true)}>
                    {words.change}<span className="sr-only">{words.changeSuffix}</span>
                  </Button>
                </>
              )}
            </div>
          ) : null}
          {preparing ? (
            <div className="rounded-card border border-border bg-surface p-4">
              <WorkingState
                label={current.status === "queued" ? m.project.clipRender.waiting : words.cutting}
                progress={current.status === "queued" ? null : current.progress_percent}
                progressLabel={m.project.clipRender.progress}
                detail={words.cuttingText}
              />
            </div>
          ) : null}
          {failed ? (
            <InlineAlert
              title={m.project.clipRender.failed}
              action={
                <Button size="sm" variant="secondary" onClick={() => void retry()} disabled={busy}>
                  <RotateCcw aria-hidden="true" />
                  {busy ? m.project.clipRender.retrying : m.common.tryAgain}
                </Button>
              }
            >
              {current.status === "failed" ? m.project.clipErrors[clipErrorKind(current)] : words.stoppedResponding} {words.nothingChanged}
            </InlineAlert>
          ) : null}
          {actionError ? <InlineAlert title={m.common.thatDidNotWork}>{actionError}</InlineAlert> : null}
        </section>
        <aside aria-label={words.theClip} className="min-w-0">
          <div className="mx-auto aspect-video w-full overflow-hidden rounded-block border border-border bg-black lg:max-w-none">
            {ready ? (
              <video
                controls
                playsInline
                preload="metadata"
                src={`${clipContentUrl(current.id)}#t=0.1`}
                className="size-full object-contain"
                aria-label={words.previewOf(current.title)}
              />
            ) : (
              <div className="flex size-full items-center justify-center text-subtle">
                <Clapperboard aria-hidden="true" className="size-6" />
              </div>
            )}
          </div>
          <p className="mt-2 text-caption text-subtle">{words.original}</p>
        </aside>
      </div>
    </div>
  );
}
