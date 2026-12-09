"use client";

import { Download, PackageOpen } from "lucide-react";
import { useEffect, useState } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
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
  const m = useMessages();
  const words = m.settings.dataExport;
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
          {words.title}
        </span>
      }
      description={words.description}
    >
      <div className="space-y-3">
        {view === null ? (
          <div role="status" aria-label={m.common.loading} className="h-11" />
        ) : view.kind === "working" ? (
          <p role="status" className="flex items-center gap-2 text-sm text-muted">
            <Spinner className="size-4" />
            {words.working(view.stage === "queued" ? words.queued : words.building)}
          </p>
        ) : view.kind === "ready" ? (
          <div className="flex flex-col gap-3 rounded-block border border-border bg-surface-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">
              {words.ready(view.size !== null ? formatBytes(view.size) : "", view.until ? formatDate(view.until) : "")}
            </p>
            <div className="flex shrink-0 flex-wrap gap-2">
              <a href={exportDownloadUrl(view.id)} download className={buttonClasses("primary", "sm")}>
                <Download aria-hidden="true" />
                {words.download}
              </a>
              <Button variant="secondary" size="sm" onClick={() => void start()} disabled={busy}>
                {words.makeNew}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {view.kind === "failed" ? <FormError>{view.message ?? words.failed}</FormError> : null}
            <Button onClick={() => void start()} disabled={busy}>
              <PackageOpen aria-hidden="true" />
              {busy ? words.starting : view.kind === "failed" ? m.common.tryAgain : words.prepare}
            </Button>
          </div>
        )}
        <FormError>{error}</FormError>
      </div>
    </Panel>
  );
}
