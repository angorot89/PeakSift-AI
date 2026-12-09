"use client";

import { ExternalLink, RefreshCw } from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { useRefresh } from "@/components/app/analytics-view";
import { DailyChart } from "@/components/app/analytics/daily-chart";
import { PageHeader } from "@/components/app/page-header";
import { useMessages } from "@/components/i18n/i18n-provider";
import { ErrorState } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { InlineAlert } from "@/components/ui/inline-alert";
import { Panel } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/format";
import {
  getVideoPerformance,
  metric,
  percent,
  positionText,
  reportingDay,
  seconds,
  seriesOf,
  syncLabel,
  viewDefinition,
  type VideoPerformanceDetail,
} from "@/lib/performance";
import type { Messages } from "@/lib/i18n/messages";
import { useApi } from "@/lib/use-api";
import { usePolling } from "@/lib/use-polling";

type Provenance = Record<string, unknown>;
const section = (p: Provenance, key: string) => (p[key] ?? {}) as Record<string, unknown>;

/** How the short was made, from the normalized snapshot recorded when it was published. */
export function provenanceRows(p: Provenance, m: Pick<Messages, "analytics" | "brand">): [string, string][] {
  const words = m.analytics.provenance;
  const styles = m.brand.styles as Record<string, string>;
  const recipes = m.brand.recipes as Record<string, string>;
  const positions = m.brand.preview.srPositions as Record<string, string>;
  const duckings = m.brand.builder.duckings as Record<string, string>;
  const rows: [string, string][] = [];
  const auto = section(p, "auto_edit");
  rows.push([words.madeWith, auto.used ? words.autoEdit(auto.planner === "local_ai" ? words.localAi : words.rules) : words.byHand]);
  if (p.recipe) rows.push([words.recipe, recipes[String(p.recipe)] ?? String(p.recipe)]);
  if (p.layout) rows.push([words.framing, styles[String(p.layout)] ?? String(p.layout).replaceAll("_", " ")]);
  const captions = section(p, "captions");
  const captionParts = [
    captions.preset ? (styles[String(captions.preset)] ?? String(captions.preset)) : null,
    captions.position ? (positions[String(captions.position)] ?? String(captions.position)) : null,
  ].filter(Boolean);
  rows.push([words.captions, captions.enabled ? captionParts.join(", ") || words.on : words.off]);
  const hook = section(p, "hook");
  rows.push([
    words.openingHook,
    hook.enabled ? `${words.hookLength(Number(hook.length_chars))}${hook.duration_seconds ? words.hookSeconds(Number(hook.duration_seconds)) : ""}` : words.none,
  ]);
  const visuals = section(p, "visuals");
  rows.push([
    words.visuals,
    visuals.count ? words.visualsValue(Number(visuals.count), Number(visuals.cutaways), Number(visuals.pips), Number(visuals.overlays)) : words.none,
  ]);
  const audio = section(p, "audio");
  const ducking = audio.ducking ? words.ducking((duckings[String(audio.ducking)] ?? String(audio.ducking)).toLowerCase()) : "";
  rows.push([words.audio, [audio.music ? `${words.music}${ducking}` : words.noMusic, words.soundEffects(Number(audio.sfx_count ?? 0))].join(" · ")]);
  const candidate = section(p, "candidate");
  if (candidate.rank) {
    rows.push([
      words.moment,
      `#${candidate.rank}${candidate.category ? `, ${candidate.category}` : ""}${candidate.score !== undefined && candidate.score !== null ? words.score(Number(candidate.score)) : ""}`,
    ]);
  }
  return rows;
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-block border border-border bg-surface px-4 py-3">
      <dt className="text-xs text-subtle">{label}</dt>
      <dd className="mt-1">
        <span className="tabular block text-xl font-semibold text-foreground">{value}</span>
        {note ? <span className="mt-0.5 block text-caption text-subtle">{note}</span> : null}
      </dd>
    </div>
  );
}

export function VideoAnalyticsView() {
  const m = useMessages();
  const words = m.analytics;
  const detail = words.detail;
  const { contentId } = useParams<{ contentId: string }>();
  const load = useCallback(() => getVideoPerformance(contentId), [contentId]);
  const { data, error, loading, reload } = useApi(load);
  const [live, setLive] = useState<VideoPerformanceDetail | null>(null);
  const video = live ?? data;
  const poll = useCallback(async () => setLive(await getVideoPerformance(contentId)), [contentId]);
  const refreshing = video?.latest_sync?.status === "queued" || video?.latest_sync?.status === "syncing";
  usePolling(Boolean(refreshing), poll);
  const { busy, message, refresh } = useRefresh(contentId, poll);
  const versions = useMemo(() => [...new Set(video?.daily.map((d) => d.metric_version) ?? [])], [video]);

  if (loading && !video) {
    return (
      <div role="status" aria-label={words.loading} className="space-y-3">
        <Skeleton className="h-10 w-2/3 rounded-control" />
        <Skeleton className="h-40 w-full rounded-block" />
      </div>
    );
  }
  if (error || !video) return <ErrorState title={words.loadError} message={error ?? m.common.tryAgain} onRetry={reload} />;

  const sync = syncLabel(video.latest_sync, words.rules);
  return (
    <>
      <PageHeader
        title={video.title}
        back={{ href: "/analytics", label: words.title }}
        description={`${words.published(formatDate(video.published_at))}${video.privacy ? ` · ${words.privacy[video.privacy] ?? video.privacy}` : ""}`}
        action={
          <>
            {video.edit_id ? (
              <ButtonLink href={`/shorts/${video.edit_id}`} variant="secondary">
                {words.openShort}
              </ButtonLink>
            ) : null}
            {video.video_url ? (
              <a href={video.video_url} target="_blank" rel="noopener noreferrer"
                 className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm text-muted hover:text-foreground">
                {words.openOnYouTube} <ExternalLink aria-hidden="true" className="size-3.5" />
              </a>
            ) : null}
            <Button variant="secondary" onClick={refresh} disabled={busy || refreshing}>
              <RefreshCw aria-hidden="true" />
              {refreshing ? words.rules.refreshing : words.refresh}
            </Button>
          </>
        }
      />
      <div className="space-y-6">
        {video.simulated ? (
          <InlineAlert tone="warning" title={words.simulatedTitle}>
            {words.simulatedShort}
          </InlineAlert>
        ) : null}
        {video.remote_status === "remote_missing" ? (
          <InlineAlert tone="info" title={words.noLongerOnYouTube}>
            {words.noLongerText}
          </InlineAlert>
        ) : null}
        {sync && !refreshing ? <InlineAlert tone="warning" title={words.lastRefreshFailed}>{sync}</InlineAlert> : null}
        {message ? <InlineAlert tone="warning" title={words.notRefreshed}>{message}</InlineAlert> : null}

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Tile label={words.figures.views} value={metric(video.views)} note={words.figures.liveCounter} />
          <Tile label={words.figures.engaged} value={metric(video.engaged_views)} note={words.figures.processedDays} />
          <Tile label={words.figures.avgViewed} value={percent(video.average_view_percentage)} note={words.figures.replays} />
          <Tile label={words.figures.likes} value={metric(video.likes)} />
          <Tile label={words.figures.comments} value={metric(video.comments)} />
        </dl>

        <Panel
          title={detail.earlyWindows}
          description={detail.earlyText}
        >
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={detail.earlyScroll}>
            <table className="w-full min-w-[520px] text-start text-sm">
              <caption className="sr-only">{detail.earlyWindows}</caption>
              <thead className="text-xs text-subtle">
                <tr>
                  {Object.values(detail.windowColumns).map((h) => (
                    <th key={h} scope="col" className="px-2 py-1.5 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="tabular">
                {video.windows.map((w) => (
                  <tr key={w.key} className="border-t border-border">
                    <th scope="row" className="px-2 py-1.5 font-normal text-muted">{words.rules.windows[w.key]}</th>
                    <td className="px-2 py-1.5">{metric(w.engaged_views)}</td>
                    <td className="px-2 py-1.5">{percent(w.average_view_percentage)}</td>
                    <td className="px-2 py-1.5">{metric(w.likes)}</td>
                    <td className="px-2 py-1.5">{metric(w.comments)}</td>
                    <td className="px-2 py-1.5 text-muted">
                      {w.status === "complete" ? detail.complete : w.status === "open" ? detail.processing(w.days_reported, w.days_expected) : detail.daysMissing}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {video.positions.length ? (
            <ul className="mt-4 space-y-1 text-sm text-muted">
              {video.positions.map((p) => (
                <li key={p.metric}>
                  {detail.firstWeekLine(p.metric === "engaged_views" ? detail.firstWeekEngaged : detail.firstWeekViewed, positionText(p, words.rules))}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted">{detail.noComparison}</p>
          )}
        </Panel>

        <Panel
          title={detail.daily}
          description={video.processed_through ? detail.dailyProcessed(reportingDay(video.processed_through)) : detail.dailyNotYet}
        >
          {video.daily.length ? (
            <div className="space-y-8">
              <div className="grid gap-8 lg:grid-cols-2">
                <DailyChart title={detail.engagedPerDay} points={seriesOf(video.daily, "engaged_views")} format={metric} />
                <DailyChart title={detail.viewedPerDay} points={seriesOf(video.daily, "average_view_percentage")}
                            format={(v) => (v === null ? "—" : `${Math.round(v)}%`)} />
              </div>
              {versions.length > 1 ? (
                <p className="text-xs text-subtle">{detail.definitionChanged}</p>
              ) : null}
              <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={detail.dailyScroll}>
                <table className="w-full min-w-[560px] text-start text-sm">
                  <caption className="sr-only">{detail.dailyCaption}</caption>
                  <thead className="text-xs text-subtle">
                    <tr>
                      {Object.values(detail.dailyColumns).map((h) => (
                        <th key={h} scope="col" className="px-2 py-1.5 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="tabular">
                    {video.daily.map((day) => (
                      <tr key={`${day.date}-${day.metric_version}`} className="border-t border-border">
                        <th scope="row" className="px-2 py-1.5 font-normal text-muted" title={viewDefinition(day.metric_version, words.rules)}>
                          {reportingDay(day.date)}
                        </th>
                        <td className="px-2 py-1.5">{metric(day.views)}</td>
                        <td className="px-2 py-1.5">{metric(day.engaged_views)}</td>
                        <td className="px-2 py-1.5">{percent(day.average_view_percentage)}</td>
                        <td className="px-2 py-1.5">{seconds(day.average_view_duration_seconds)}</td>
                        <td className="px-2 py-1.5">{metric(day.likes)}</td>
                        <td className="px-2 py-1.5">{metric(day.comments)}</td>
                        <td className="px-2 py-1.5">{metric(day.subscribers_gained)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted">{detail.noDays}</p>
          )}
        </Panel>

        <Panel title={detail.madeTitle} description={detail.madeText}>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {provenanceRows(video.provenance, m).map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 border-b border-border py-1.5">
                <dt className="text-muted">{label}</dt>
                <dd className="text-end text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </>
  );
}
