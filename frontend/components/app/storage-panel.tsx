"use client";

import { HardDrive } from "lucide-react";
import { useEffect, useState } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { FormError } from "@/components/ui/form-error";
import { Panel } from "@/components/ui/panel";
import { errorMessage } from "@/lib/api";
import { getStorageUsage, storageView, type StorageUsage } from "@/lib/storage-usage";

const BAR = { ok: "bg-accent", nearly: "bg-warning", full: "bg-danger" } as const;

/**
 * Settings → Storage: how much of the creator's allowance their videos, Shorts, sounds and
 * visuals take up, by kind. When it is full, new uploads wait; renders still finish.
 */
export function StoragePanel() {
  const m = useMessages();
  const words = m.settings.storage;
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getStorageUsage()
      .then((found) => !cancelled && setUsage(found))
      .catch((failure: unknown) => !cancelled && setError(errorMessage(failure)));
    return () => {
      cancelled = true;
    };
  }, []);

  const view = usage ? storageView(usage) : null;
  const summary = view ? (view.limit === null ? words.used(view.used) : words.usedOf(view.used, view.limit)) : "";
  const note = view?.level === "full" ? words.full : view?.level === "nearly" && view.left ? words.nearly(view.left) : null;
  return (
    <Panel
      id="storage"
      title={
        <span className="inline-flex items-center gap-2">
          <HardDrive aria-hidden="true" className="size-4 text-accent-soft" />
          {words.title}
        </span>
      }
      description={words.description}
    >
      {error ? (
        <FormError>{error}</FormError>
      ) : view === null ? (
        <div role="status" aria-label={m.common.loading} className="h-11" />
      ) : (
        <div className="space-y-3">
          <p className="text-sm font-medium text-foreground">{summary}</p>
          {view.percent !== null && (
            <div
              role="meter"
              aria-label={words.meter}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={view.percent}
              aria-valuetext={summary}
              className="h-2 overflow-hidden rounded-full bg-foreground/10"
            >
              <div className={`h-full rounded-full ${BAR[view.level]}`} style={{ width: `${Math.max(view.percent, 1)}%` }} />
            </div>
          )}
          {note && (
            <p role={view.level === "full" ? "alert" : undefined} className={`text-sm ${view.level === "full" ? "text-danger" : "text-warning"}`}>
              {note}
            </p>
          )}
          {view.rows.length > 0 && (
            <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 text-sm">
              {view.rows.map((row) => (
                <div key={row.kind} className="contents">
                  <dt className="text-muted">{words.kinds[row.kind]}</dt>
                  <dd className="text-end tabular-nums text-foreground">{row.size}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
    </Panel>
  );
}
