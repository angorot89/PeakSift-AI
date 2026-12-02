"use client";

import { Download, PackageOpen } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { buttonClasses } from "@/components/ui/button-styles";
import { FormError } from "@/components/ui/form-error";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/progress";
import { errorMessage } from "@/lib/api";
import { EXPORT_POLL_MS, exportDownloadUrl, exportView, getLatestExport, startExport, type DataExport } from "@/lib/data-export";
import { formatBytes, formatDate } from "@/lib/format";

/**
 * Settings → Download your data: one archive of everything PeakSift holds for the creator
 * (account, projects, transcripts, moments, Shorts settings, brands, templates, publishing and
 * analytics, and every media file). It is made in the background; the panel follows its real
 * stage and offers the download until it expires.
 */
export function DataExportPanel() {
  const [latest, setLatest] = useState<DataExport | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const view = latest === undefined ? null : exportView(latest);
  const working = view?.kind === "working";

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    const ask = () => {
      getLatestExport()
        .then((found) => {
          if (cancelled) return;
          setLatest(found);
          if (found && (found.status === "queued" || found.status === "building")) timer = window.setTimeout(ask, EXPORT_POLL_MS);
        })
        .catch((failure: unknown) => {
          if (!cancelled) setError(errorMessage(failure));
        });
    };
    if (latest === undefined || working) ask();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // Ask on arrival and while an archive is being made.
  }, [working]); // eslint-disable-line react-hooks/exhaustive-deps

  async function start() {
    setBusy(true);
    setError(null);
    try {
      setLatest(await startExport());
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel
      id="download-data"
      title={
        <span className="inline-flex items-center gap-2">
          <PackageOpen aria-hidden="true" className="size-4 text-accent-soft" />
          Download your data
        </span>
      }
      description="One ZIP with your account, projects, transcripts, moments, Shorts and their settings, brands, templates, publishing history and analytics, and every video, sound and image you uploaded or made. Passwords and platform tokens are never included."
    >
      <div className="space-y-3">
        {view === null ? (
          <div role="status" aria-label="Loading" className="h-11" />
        ) : view.kind === "working" ? (
          <p role="status" className="flex items-center gap-2 text-sm text-muted">
            <Spinner className="size-4" />
            {view.text}… Long videos take a while; you can leave this page.
          </p>
        ) : view.kind === "ready" ? (
          <div className="flex flex-col gap-3 rounded-block border border-border bg-surface-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">
              Your archive is ready{view.size !== null ? ` (${formatBytes(view.size)})` : ""}
              {view.until ? `. It can be downloaded until ${formatDate(view.until)}.` : "."}
            </p>
            <div className="flex shrink-0 flex-wrap gap-2">
              <a href={exportDownloadUrl(view.id)} download className={buttonClasses("primary", "sm")}>
                <Download aria-hidden="true" />
                Download
              </a>
              <Button variant="secondary" size="sm" onClick={() => void start()} disabled={busy}>
                Make a new one
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {view.kind === "failed" ? <FormError>{view.text}</FormError> : null}
            <Button onClick={() => void start()} disabled={busy}>
              <PackageOpen aria-hidden="true" />
              {busy ? "Starting…" : view.kind === "failed" ? "Try again" : "Prepare my download"}
            </Button>
          </div>
        )}
        <FormError>{error}</FormError>
      </div>
    </Panel>
  );
}
