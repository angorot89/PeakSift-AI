"use client";

import { ArrowRight, ArrowUpRight, Film, Folder, Scissors, Search, SearchX } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { EmptyState } from "@/components/app/states";
import { useRelativeTime } from "@/components/app/workspace-words";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { inputClasses } from "@/components/ui/input-styles";
import { LayoutPicker } from "@/components/ui/layout-picker";
import { selectClasses } from "@/components/ui/select-styles";
import { FrameTag, VideoFrame } from "@/components/ui/video-frame";
import { currentFormatLocale, formatDate } from "@/lib/format";
import { matchingProjects, type ProjectSort } from "@/lib/project-browser";
import type { Project } from "@/lib/projects";
import { useApi } from "@/lib/use-api";
import { useStoredFlag } from "@/lib/use-stored-flag";
import { videoContentUrl } from "@/lib/videos";
import { clock, getHome, getProjectSummary, type NextAction, type ProjectSummary } from "@/lib/workspace";

const PAGE_SIZE = 12;
const tones = { attention: "bg-warning", action: "bg-accent-soft", waiting: "bg-violet", done: "bg-success" };

type Preview = Pick<Project, "id" | "name" | "created_at">;

export function ProjectCard({ project, summary, action, list = false, gallery = false }: {
  project: Preview;
  summary?: ProjectSummary;
  action?: NextAction;
  list?: boolean;
  gallery?: boolean;
}) {
  const m = useMessages();
  const ago = useRelativeTime();
  const source = summary?.source;
  const next = action ?? summary?.next_action;
  const playable = source?.status === "ready";
  const count = summary?.detection?.candidates ?? 0;
  const frame = (
    <VideoFrame
      src={playable ? videoContentUrl(source.id) : null}
      at={Math.min(3, (source?.duration_seconds ?? 2) / 3)}
      icon={source ? Film : Folder}
      hoverPlay
      className={list ? "w-24 shrink-0 rounded-control sm:w-32" : gallery ? "w-full rounded-md" : "w-full border-b border-border"}
    >
      {playable && source.duration_seconds ? <FrameTag className="end-2 bottom-2">{clock(source.duration_seconds)}</FrameTag> : null}
      {count > 0 && !list && !gallery ? (
        <FrameTag className="start-3 top-3 inline-flex items-center gap-1.5">
          <Scissors className="size-3.5" aria-hidden="true" /> {m.project.momentCount(count)}
        </FrameTag>
      ) : null}
    </VideoFrame>
  );

  if (gallery) {
    return (
      <li className="group relative min-w-0">
        <Link
          href={`/projects/${project.id}`}
          className="block rounded-block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          {frame}
          <span className="mt-1.5 block truncate text-[clamp(1rem,1.46vw,1.375rem)] leading-tight font-extrabold tracking-tight transition-colors group-hover:text-accent-soft rtl:tracking-normal">
            <bdi>{project.name}</bdi>
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-small text-muted xl:text-sm">
            {count ? <span>{m.project.momentCount(count)} · </span> : null}
            {summary ? ago(summary.last_activity_at) : m.home.projects.created(formatDate(project.created_at))}
          </span>
        </Link>
        {next ? (
          <Link
            href={next.href}
            title={next.description}
            className="absolute start-2 top-2 inline-flex min-h-9 max-w-[calc(100%-1rem)] items-center gap-2 rounded-control bg-black/80 px-3 text-small font-medium text-white opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent pointer-coarse:opacity-100"
          >
            <span className="sr-only">{project.name} · {m.home.tones[next.tone]} · </span>
            <span className="truncate">{next.cta ?? next.title}</span>
            <ArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          </Link>
        ) : null}
      </li>
    );
  }

  return (
    <li className={`group relative flex min-w-0 rounded-card border border-border bg-surface shadow-card transition-colors hover:border-border-strong focus-within:border-accent/70 ${list ? "flex-wrap items-center gap-3 p-3 sm:gap-4" : "flex-col overflow-hidden"}`}>
      <Link href={`/projects/${project.id}`} className={`flex min-w-0 flex-1 rounded-block outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset ${list ? "items-center gap-3 sm:gap-4" : "flex-col"}`}>
        {frame}
        <span className={`flex min-w-0 flex-1 items-start gap-3 ${list ? "" : "px-4 py-3.5"}`}>
          <span className="min-w-0 flex-1">
            <span dir="auto" className="line-clamp-2 font-semibold break-words text-foreground">{project.name}</span>
            <span className="mt-1 flex flex-wrap items-center gap-x-2 text-small text-subtle">
              {summary ? (
                <>
                  <span>{ago(summary.last_activity_at)}</span>
                  {summary.shorts.ready > 0 ? <span>· {m.project.clips.shortCount(summary.shorts.ready)}</span> : null}
                </>
              ) : m.home.projects.created(formatDate(project.created_at))}
            </span>
          </span>
          <ArrowUpRight aria-hidden="true" className="mt-1 size-4 shrink-0 text-subtle transition-colors group-hover:text-accent-soft rtl:-scale-x-100" />
        </span>
      </Link>
      {next ? (
        <Link href={next.href} title={next.description}
          className={`flex min-w-0 items-center gap-2.5 text-small font-medium text-muted transition-colors hover:bg-accent/[0.08] hover:text-accent-soft focus-visible:outline-2 focus-visible:outline-accent focus-visible:-outline-offset-2 ${list ? "w-full rounded-control bg-surface-2 px-3 py-2.5 md:w-auto md:max-w-[45%]" : "border-t border-border px-4 py-3"}`}>
          <span className={`size-1.5 shrink-0 rounded-full ${tones[next.tone]}`} />
          <span className="sr-only">{project.name} · {m.home.tones[next.tone]}</span>
          <span className="flex-1">{next.title}</span>
          {action?.cta ? <span className="max-w-[52%] truncate text-accent-soft">{action.cta}</span> : null}
          <ArrowRight aria-hidden="true" className="size-4 shrink-0 rtl:rotate-180" />
        </Link>
      ) : null}
    </li>
  );
}

// The Home result already covers recent projects. Fetch older summaries only as
// their page is shown. The project itself stays usable if a preview fails.
function OlderProject({ project, list }: { project: Project; list: boolean }) {
  const load = useCallback(() => getProjectSummary(project.id), [project.id]);
  const { data } = useApi(load);
  return <ProjectCard project={project} summary={data ?? undefined} list={list} />;
}

export const PROJECT_GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3";

export function ProjectList({ projects }: { projects: Project[] }) {
  const m = useMessages();
  const t = m.home.projects;
  const { data, loading } = useApi(getHome);
  const summaries = new Map(data?.projects.map((item) => [item.id, item]));
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<ProjectSort>("newest");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [list, setList] = useStoredFlag("peaksift.projects.list");
  const results = matchingProjects(projects, query, sort, currentFormatLocale());

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative w-full sm:max-w-md sm:min-w-48 sm:flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-subtle" />
          <input type="search" value={query} autoComplete="off" aria-label={t.search} placeholder={t.search}
            className={`${inputClasses} bg-surface ps-10`}
            onChange={(event) => { setQuery(event.target.value); setLimit(PAGE_SIZE); }} />
        </div>
        <span role="status" className="tabular text-small text-subtle">{results.length} / {projects.length}</span>
        <select aria-label={m.shorts.library.sort} value={sort} className={`${selectClasses} ms-auto max-w-[48%] sm:max-w-44`}
          onChange={(event) => { setSort(event.target.value as ProjectSort); setLimit(PAGE_SIZE); }}>
          {(["newest","oldest","name"] as const).map((key) => <option key={key} value={key}>{t[key]}</option>)}
        </select>
        <LayoutPicker value={list ? "list" : "grid"} onChange={(value) => setList(value === "list")} />
      </div>
      {results.length ? (
        <ul className={list ? "space-y-2" : PROJECT_GRID}>
          {results.slice(0,limit).map((project) => {
            const summary = summaries.get(project.id);
            return summary || loading || !data ? (
              <ProjectCard key={project.id} project={project} summary={summary} list={list} />
            ) : <OlderProject key={project.id} project={project} list={list} />;
          })}
        </ul>
      ) : (
        <EmptyState compact icon={SearchX} title={t.noMatch} description={m.shorts.library.noMatchQuery(query)}
          action={<Button variant="secondary" onClick={() => setQuery("")}>{t.clear}</Button>} />
      )}
      {results.length > limit ? (
        <Button variant="secondary" className="w-full" onClick={() => setLimit(limit + PAGE_SIZE)}>{t.more}</Button>
      ) : null}
    </div>
  );
}
