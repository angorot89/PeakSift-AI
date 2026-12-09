"use client";

import { Download, Play, RotateCcw, Smartphone } from "lucide-react";
import { buttonClasses } from "@/components/ui/button-styles";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/progress";
import { StatusPill } from "@/components/ui/status-pill";
import { describeEdit, editContentUrl, editDownloadUrl, isEditActive, layoutName, type ClipEdit } from "@/lib/edits";
import { formatDateTime, formatDuration, joinList } from "@/lib/format";
import { summaryChanges, versionNumbers } from "@/lib/version-diff";

function VersionStatus({ edit }: { edit: ClipEdit }) {
  const words = useMessages().editor.versions;
  if (edit.status === "ready") return <StatusPill tone="success">{words.ready}</StatusPill>;
  if (edit.status === "failed") return <StatusPill tone="danger">{words.failed}</StatusPill>;
  if (edit.is_stale) return <StatusPill tone="warning">{words.stalled}</StatusPill>;
  const stage = edit.status === "queued" ? words.queued : edit.status === "validating" ? words.validating : words.rendering;
  return (
    <StatusPill tone="processing">
      {stage}
      {edit.progress_percent > 0 && edit.status !== "queued" ? <span className="tabular"> · {edit.progress_percent}%</span> : null}
    </StatusPill>
  );
}

/** "New: Large captions, Big words · Removed: Teaser" — what this version changed. Every
 * version has different settings, so one with the same summary changed details (timing, text,
 * positions) that the summary does not name. */
function Changes({ added, removed, first }: { added: string[]; removed: string[]; first: boolean }) {
  const words = useMessages().editor.versions;
  if (first) return null;
  if (!added.length && !removed.length) return <p className="mt-1 text-xs text-subtle">{words.sameTools}</p>;
  return (
    <p className="mt-1 text-xs text-pretty text-accent-soft">
      {added.length ? words.added(joinList(added)) : ""}
      {added.length && removed.length ? " · " : ""}
      {removed.length ? words.removed(joinList(removed)) : ""}
    </p>
  );
}

/**
 * Every rendered (or rendering) version of this clip, numbered (the newest has the highest
 * number) and named by its settings — never by id — with what it changed compared with the
 * version before it. Selecting a ready version shows the actual rendered MP4 on the stage.
 */
export function VersionList({
  edits,
  total,
  selectedId,
  onSelect,
  onRetry,
  retryingId,
}: {
  /** Newest first. */
  edits: ClipEdit[];
  /** How many versions the clip has (the list may be the newest of them). */
  total: number;
  selectedId: string | null;
  onSelect: (edit: ClipEdit) => void;
  onRetry: (edit: ClipEdit) => void;
  retryingId: string | null;
}) {
  const messages = useMessages().editor;
  const words = messages.versions;
  const numbers = versionNumbers(edits.length, total);
  return (
    <ul className="space-y-2" aria-label={words.list}>
      {edits.map((edit, index) => {
        const ready = edit.status === "ready";
        const stuck = edit.status === "failed" || (isEditActive(edit.status) && edit.is_stale);
        const selected = selectedId === edit.id;
        const summary = describeEdit(edit, messages);
        const before = edits[index + 1];
        const changes = summaryChanges(summary, before ? describeEdit(before, messages) : null);
        const settings = summary.split(" · ").slice(1).join(" · ");
        const name = words.name(numbers[index], summary);
        return (
          <li
            key={edit.id}
            aria-label={words.label(numbers[index], summary)}
            className={`flex items-center gap-3 rounded-block border p-2.5 transition-colors ${
              selected ? "border-accent/60 bg-accent/[0.05]" : "border-border bg-surface-2/50"
            }`}
          >
            <span className="relative flex h-14 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-black text-subtle">
              {ready ? (
                <video
                  aria-hidden="true"
                  tabIndex={-1}
                  muted
                  preload="metadata"
                  src={`${editContentUrl(edit.id)}#t=1`}
                  className="size-full object-cover"
                />
              ) : isEditActive(edit.status) && !edit.is_stale ? (
                <Spinner className="size-3.5" />
              ) : (
                <Smartphone aria-hidden="true" className="size-3.5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">
                {words.version(numbers[index])}
                <span className="font-normal text-muted"> · {layoutName(edit.layout, messages)}</span>
              </p>
              <p className="line-clamp-2 text-xs text-muted" title={settings}>
                {settings}
              </p>
              <Changes {...changes} first={!before} />
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                <VersionStatus edit={edit} />
                {ready && edit.duration_seconds != null ? (
                  <span className="tabular text-xs text-subtle">{formatDuration(edit.duration_seconds)}</span>
                ) : null}
                <span className="text-xs text-subtle">{formatDateTime(edit.created_at)}</span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {ready ? (
                <>
                  <Button
                    variant={selected ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => onSelect(edit)}
                    aria-pressed={selected}
                    aria-label={words.playLabel(name)}
                  >
                    <Play aria-hidden="true" />
                    <span className="hidden sm:inline">{selected ? words.playing : words.play}</span>
                  </Button>
                  <a
                    href={editDownloadUrl(edit.id)}
                    download
                    className={buttonClasses("ghost", "sm", "px-2")}
                    aria-label={words.downloadLabel(name)}
                  >
                    <Download aria-hidden="true" />
                  </a>
                </>
              ) : stuck ? (
                <Button variant="secondary" size="sm" onClick={() => onRetry(edit)} disabled={retryingId === edit.id} aria-label={words.retryLabel(name)}>
                  <RotateCcw aria-hidden="true" />
                  {retryingId === edit.id ? words.retrying : words.retry}
                </Button>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
