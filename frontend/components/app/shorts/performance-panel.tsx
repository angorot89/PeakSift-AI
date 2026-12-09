"use client";

import { BarChart3, Lightbulb, Link2 } from "lucide-react";
import { useCallback } from "react";
import { DailyChart } from "@/components/app/analytics/daily-chart";
import { useMessages } from "@/components/i18n/i18n-provider";
import { ButtonLink } from "@/components/ui/button-link";
import { InlineAlert } from "@/components/ui/inline-alert";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/progress";
import {
  getInsights,
  getVideoPerformance,
  type Insights,
  metric,
  percent,
  positionText,
  type VideoPerformanceDetail,
} from "@/lib/performance";
import { analyticsHref, analyticsReady, performanceFreshness, performanceTotals, relatedInsights, type ShortDetail } from "@/lib/shorts";
import { useApi } from "@/lib/use-api";

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="min-w-0 rounded-block border border-border bg-surface-2/60 px-3.5 py-3">
      <dt className="text-caption text-subtle">{label}</dt>
      <dd className="mt-1">
        <span className="tabular block text-xl font-semibold text-foreground">{value}</span>
        {note ? <span className="mt-0.5 block text-caption text-subtle">{note}</span> : null}
      </dd>
    </div>
  );
}

function Figures({ detail, insights }: { detail: VideoPerformanceDetail; insights: Insights | null }) {
  const m = useMessages();
  const w = m.shorts.performance;
  const totals = performanceTotals(detail);
  const firstWeek = detail.daily.filter((day) => totals.firstWeek.has(day.date));
  const related = insights ? relatedInsights(insights, detail.id) : [];
  return (
    <div className="space-y-5">
      {detail.simulated ? (
        <InlineAlert tone="warning" title={w.simulatedTitle}>
          {w.simulatedText}
        </InlineAlert>
      ) : null}
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Tile label={w.views} value={metric(detail.views)} note={w.liveCounter} />
        <Tile label={w.watchTime} value={totals.watchTime} note={totals.watchTime === "—" ? w.notReported : w.processedDays} />
        <Tile label={w.averageViewed} value={percent(detail.average_view_percentage)} note={w.replays} />
        <Tile label={w.likes} value={metric(detail.likes)} />
        <Tile label={w.comments} value={metric(detail.comments)} />
        <Tile label={w.subscribers} value={totals.subscribers} note={totals.subscribers === "—" ? w.notReported : w.processedDays} />
      </dl>
      {firstWeek.length ? (
        <DailyChart
          title={w.chartTitle}
          points={firstWeek.map((day) => ({ date: day.date, value: day.engaged_views }))}
          format={metric}
        />
      ) : null}
      {detail.positions.length ? (
        <ul className="space-y-1 text-sm text-muted">
          {detail.positions.map((p) => (
            <li key={p.metric}>
              {(p.metric === "engaged_views" ? w.firstWeekEngaged : w.firstWeekAverage)(positionText(p, m.analytics.rules))}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">{w.tooEarly}</p>
      )}
      {related.length ? (
        <div className="space-y-2">
          {related.map((insight) => (
            <p key={insight.id} className="flex gap-2.5 rounded-block border border-border bg-surface-2/60 px-3.5 py-3 text-sm text-pretty text-muted">
              <Lightbulb aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-soft" />
              <span>
                <span className="font-medium text-foreground">{w.observed}</span>
                {insight.statement}
              </span>
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/**
 * How a published Short is doing: only what YouTube reported ("—" otherwise), how fresh it is,
 * and observed patterns that include this Short — never a prediction.
 */
export function PerformancePanel({ short }: { short: ShortDetail }) {
  const m = useMessages();
  const w = m.shorts.performance;
  const contentId = short.performance?.content_id ?? null;
  const loadDetail = useCallback(() => (contentId ? getVideoPerformance(contentId) : Promise.resolve(null)), [contentId]);
  const { data: detail, error, loading } = useApi(loadDetail);
  const { data: insights } = useApi(getInsights);
  const onYouTube = short.status === "published" || short.status === "on_youtube";
  if (short.kind !== "short" || !onYouTube) return null;
  const freshness = performanceFreshness(short.analytics, detail ?? null, m.shorts);
  return (
    <Panel
      id="performance"
      title={w.title}
      description={freshness}
      actions={
        <>
          {short.analytics.enabled && !analyticsReady(short.analytics) ? (
            <ButtonLink href="/settings#youtube" variant="secondary" size="sm">
              <Link2 aria-hidden="true" />
              {w.connect}
            </ButtonLink>
          ) : null}
          {contentId ? (
            <ButtonLink href={analyticsHref(contentId)} variant="secondary" size="sm">
              <BarChart3 aria-hidden="true" />
              {w.full}
            </ButtonLink>
          ) : null}
        </>
      }
    >
      {!contentId ? (
        <p className="text-sm text-muted">{w.noFigures}</p>
      ) : loading && !detail ? (
        <p role="status" className="flex items-center gap-2 text-sm text-muted">
          <Spinner /> {w.loading}
        </p>
      ) : error || !detail ? (
        <InlineAlert title={w.loadFailed}>{error ?? m.common.tryAgain}</InlineAlert>
      ) : (
        <Figures detail={detail} insights={insights} />
      )}
    </Panel>
  );
}
