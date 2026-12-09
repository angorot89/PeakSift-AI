"use client";

import { ChevronDown, EyeOff, Lightbulb, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { ErrorState } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { StatusPill } from "@/components/ui/status-pill";
import { errorMessage } from "@/lib/api";
import {
  confidenceText,
  dismissInsight,
  getInsights,
  insightsEmptyText,
  restoreInsight,
  type Insight,
  type Insights,
} from "@/lib/performance";
import { useApi } from "@/lib/use-api";

function Evidence({ insight }: { insight: Insight }) {
  const words = useMessages().analytics.insights;
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex min-h-6 items-center gap-1 rounded-md text-xs text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:min-h-11"
      >
        <ChevronDown aria-hidden="true" className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
        {words.seeEvidence}
      </button>
      {open ? (
        <div className="mt-2 grid gap-3 text-xs sm:grid-cols-2">
          {([[words.withIt, insight.group], [words.otherShorts, insight.comparison]] as const).map(([label, shorts]) => (
            <div key={label}>
              <p className="mb-1 font-medium text-subtle">{words.group(label, shorts.length)}</p>
              <ul className="space-y-0.5">
                {shorts.map((s) => (
                  <li key={s.id} className="truncate">
                    <Link href={`/analytics/${s.id}`} className="text-muted hover:text-foreground">{s.title}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function InsightCard({ insight, onChange }: { insight: Insight; onChange: (next: Insight) => void }) {
  const analytics = useMessages().analytics;
  const words = analytics.insights;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  async function toggle() {
    setBusy(true);
    setError(null);
    try {
      onChange(await (insight.dismissed ? restoreInsight(insight.id) : dismissInsight(insight.id)));
      toast(insight.dismissed ? words.shownAgain : words.hidden);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }
  return (
    <li className={`rounded-block border border-border px-4 py-3 ${insight.dismissed ? "bg-surface opacity-70" : "bg-surface-2"}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-foreground">{insight.statement}</p>
        <Button variant="ghost" size="sm" onClick={toggle} disabled={busy} aria-label={insight.dismissed ? words.showAgain : words.hide}>
          {insight.dismissed ? <RotateCcw aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
        </Button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <StatusPill tone={insight.confidence === "moderate" ? "accent" : "neutral"}>{confidenceText(insight, analytics.rules)}</StatusPill>
      </div>
      <Evidence insight={insight} />
      {error ? <p className="mt-2 text-xs text-warning">{error}</p> : null}
    </li>
  );
}

function InsightList({ data }: { data: Insights }) {
  const analytics = useMessages().analytics;
  const words = analytics.insights;
  const [items, setItems] = useState(data.insights);
  const [showHidden, setShowHidden] = useState(false);
  const replace = (next: Insight) => setItems((all) => all.map((i) => (i.id === next.id ? next : i)));
  const visible = items.filter((i) => !i.dismissed);
  const hidden = items.filter((i) => i.dismissed);
  return (
    <>
      {visible.length ? (
        <ul className="space-y-2">{visible.map((i) => <InsightCard key={i.id} insight={i} onChange={replace} />)}</ul>
      ) : (
        <p className="text-sm text-muted">
          {items.length ? words.hidAll : insightsEmptyText(data, analytics.rules)}
        </p>
      )}
      {hidden.length ? (
        <div className="mt-3">
          <button type="button" onClick={() => setShowHidden((v) => !v)} className="text-xs text-muted hover:text-foreground">
            {showHidden ? words.hideHidden(hidden.length) : words.showHidden(hidden.length)}
          </button>
          {showHidden ? <ul className="mt-2 space-y-2">{hidden.map((i) => <InsightCard key={i.id} insight={i} onChange={replace} />)}</ul> : null}
        </div>
      ) : null}
    </>
  );
}

/** Patterns among the creator's own shorts: observed, never causes or predictions. */
export function InsightsPanel() {
  const m = useMessages();
  const words = m.analytics.insights;
  const { data, error, loading, reload } = useApi(getInsights);
  return (
    <section aria-labelledby="insights-heading" className="rounded-block border border-border bg-surface px-4 py-4">
      <h3 id="insights-heading" className="flex items-center gap-2 text-title text-foreground">
        <Lightbulb aria-hidden="true" className="size-4 text-accent-soft" />
        {words.title}
        {data?.simulated ? <StatusPill tone="warning">{m.analytics.simulatedData}</StatusPill> : null}
      </h3>
      <p className="mt-1 mb-3 text-xs text-subtle">{words.text}</p>
      {loading && !data ? (
        <div role="status" aria-label={words.loading}>
          <Skeleton className="h-16 w-full rounded-block" />
        </div>
      ) : error || !data ? (
        <ErrorState title={words.unavailable} message={error ?? m.common.tryAgain} onRetry={reload} />
      ) : (
        <InsightList key={data.computed_at} data={data} />
      )}
    </section>
  );
}
