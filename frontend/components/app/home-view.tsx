"use client";

import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Palette,
  Scissors,
  Search,
  Smartphone,
  Sparkles,
  Upload,
  Wand2,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useMessages } from "@/components/i18n/i18n-provider";
import { ModeSwitch } from "@/components/app/morocco/morocco-views";
import { QuickStart } from "@/components/app/quick-start";
import { ProjectCard } from "@/components/app/project-list";
import { ErrorState } from "@/components/app/states";
import { IconButton } from "@/components/ui/icon-button";
import { SectionHeader } from "@/components/ui/section-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/ui/status-pill";
import { FrameTag, VideoFrame } from "@/components/ui/video-frame";
import { EmailStatus } from "@/components/auth/email-status";
import { editContentUrl } from "@/lib/edits";
import { formatDuration } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { shortHref, statusLabel } from "@/lib/shorts";
import { useStoredFlag } from "@/lib/use-stored-flag";
import {
  getHome,
  gettingStarted,
  type Home,
  type HomeShort,
  versionTag,
} from "@/lib/workspace";

function CreateBox({ momentsHref }: { momentsHref: string | null }) {
  const words = useMessages().shell;
  return (
    <div className="gallery-start">
      <div className="flex items-center justify-between gap-3 sm:ps-3">
        <span className="text-xl font-bold tracking-tight sm:text-2xl">{words.nav.home}</span>
        <ModeSwitch current="global" compact />
      </div>
      <QuickStart momentsHref={momentsHref ?? "/projects"} />
    </div>
  );
}

type Tool = { title: string; text: string; href: string; icon: LucideIcon; tint: string };

/** Everything PeakSift can do, one tile each, pointed at the most useful place to do it. */
function Tools({ momentsHref }: { momentsHref: string | null }) {
  const words = useMessages().home.tools;
  const tools: Tool[] = [
    { ...words.findClips, href: momentsHref ?? "/projects", icon: Search, tint: "bg-accent/20 text-accent-soft" },
    { ...words.autoEdit, href: momentsHref ?? "/projects", icon: Wand2, tint: "bg-violet/20 text-violet-200" },
    { ...words.shorts, href: "/shorts", icon: Smartphone, tint: "bg-success/20 text-emerald-200" },
    { ...words.schedule, href: "/schedule", icon: CalendarClock, tint: "bg-warning/20 text-amber-200" },
    { ...words.brand, href: "/brand", icon: Palette, tint: "bg-rose-400/20 text-rose-200" },
    { ...words.analytics, href: "/analytics", icon: BarChart3, tint: "bg-info/20 text-sky-200" },
  ];
  return (
    <section aria-labelledby="tools-heading">
      <h2 id="tools-heading" className="mb-4 text-section">
        {words.title}
      </h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {tools.map((tool) => (
          <li key={tool.href + tool.title} className="min-w-0">
            <Link
              href={tool.href}
              className="group flex h-full flex-col gap-3 rounded-card border border-border bg-surface p-4 transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className={`flex size-11 items-center justify-center rounded-block ${tool.tint}`}>
                <tool.icon aria-hidden="true" className="size-5" />
              </span>
              <span>
                <span className="block text-title">{tool.title}</span>
                <span className="mt-0.5 block text-small text-muted">{tool.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** First visit: the creation box, the tools, and what happens after a drop. */
function Welcome() {
  const words = useMessages().home.welcome;
  const steps: { icon: LucideIcon; title: string; text: string }[] = [
    { icon: Upload, ...words.upload },
    { icon: Sparkles, ...words.moments },
    { icon: Smartphone, ...words.shorts },
  ];
  return (
    <div className="space-y-6">
      <CreateBox momentsHref={null} />
      <section aria-labelledby="how-heading">
        <h2 id="how-heading" className="mb-4 text-section">
          {words.howTitle}
        </h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="rounded-card border border-border bg-surface p-5">
              <span className="flex items-center gap-3">
                <span className="tabular flex size-8 items-center justify-center rounded-full bg-accent-fill text-sm font-bold text-accent-ink">
                  {index + 1}
                </span>
                <step.icon aria-hidden="true" className="size-5 text-subtle" />
              </span>
              <p className="mt-4 text-title">{step.title}</p>
              <p className="mt-1 text-sm text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
      <Tools momentsHref={null} />
    </div>
  );
}

/** A finished Short as a vertical thumbnail: its state, length, title and project. */
function ShortTile({ short }: { short: HomeShort }) {
  const m = useMessages();
  const tag = versionTag(short.version);
  return (
    <li className="min-w-0">
      <Link
        href={shortHref(short.edit_id)}
        className="group block rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <VideoFrame
          src={editContentUrl(short.edit_id)}
          hoverPlay
          ratio="vertical"
          icon={Smartphone}
          className="rounded-block bg-surface-3 transition-opacity group-hover:opacity-95"
        >
          <span className="absolute top-2 start-2 opacity-0 transition-opacity group-focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
            <StatusPill tone={statusLabel(short.short_status, m.shorts).tone} overlay>
              {statusLabel(short.short_status, m.shorts).label}
            </StatusPill>
          </span>
          {tag ? (
            <FrameTag className="bottom-2 start-2 max-lg:hidden">
              <span aria-hidden="true">v{tag.number}</span>
              <span className="sr-only">{m.ui.version(tag.number, tag.count)}</span>
            </FrameTag>
          ) : null}
          {short.duration_seconds ? <FrameTag className="end-2 bottom-2">{formatDuration(short.duration_seconds)}</FrameTag> : null}
        </VideoFrame>
        <span className="mt-2.5 line-clamp-2 text-sm font-medium text-foreground">{short.clip_title}</span>
        <span className="mt-0.5 block truncate text-caption text-subtle">{short.project_name}</span>
      </Link>
    </li>
  );
}

/** The last tile: where to make the next Short (moments waiting, else a project, else a new one). */
function CreateTile({ home }: { home: Home }) {
  const words = useMessages().home;
  const withMoments = home.projects.find((p) => p.detection?.status === "completed" && p.detection.candidates > 0);
  const href = withMoments ? `/projects/${withMoments.id}/clips` : home.projects[0] ? `/projects/${home.projects[0].id}` : "/projects/new";
  return (
    <li className="min-w-0 only:col-span-full">
      <Link
        href={href}
        className={`flex items-center justify-center gap-3 rounded-block border border-dashed border-border-strong text-center font-medium text-muted transition-colors hover:border-subtle hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${home.recent_shorts.length
          ? "aspect-[9/16] flex-col p-2 text-xs sm:text-small"
          : "min-h-24 bg-surface/60 p-4 text-sm"}`}
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent/10">
          <Scissors aria-hidden="true" className="size-5 text-accent-soft" />
        </span>
        {words.createTile}
      </Link>
    </li>
  );
}

/** A first-run checklist from real progress; gone for good once dismissed or once a Short is ready. */
function GettingStarted({ home }: { home: Home }) {
  const words = useMessages().home.gettingStarted;
  const [dismissed, setDismissed] = useStoredFlag("peaksift.tips.getting-started");
  const { steps, complete } = gettingStarted(home);
  if (complete || dismissed) return null;
  const done = steps.filter((step) => step.done).length;
  return (
    <section aria-labelledby="start-heading" className="next-up mb-6 rounded-card border border-border bg-surface px-5 py-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="start-heading" className="text-title">{words.title}</h2>
          <p className="mt-0.5 text-sm text-muted">{words.progress(done, steps.length)}</p>
        </div>
        <IconButton aria-label={words.dismiss} size="sm" onClick={() => setDismissed(true)}>
          <X aria-hidden="true" />
        </IconButton>
      </div>
      <ol className="mt-3 grid gap-2 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.key} className="flex items-center gap-2.5 text-sm">
            <span
              aria-hidden="true"
              className={`flex size-6 shrink-0 items-center justify-center rounded-full text-caption font-semibold ${
                step.done ? "bg-success/15 text-emerald-200" : "bg-surface-3 text-subtle"
              }`}
            >
              {step.done ? <CheckCircle2 className="size-3.5" /> : index + 1}
            </span>
            <span className={step.done ? "text-muted line-through decoration-subtle/50" : "text-foreground"}>
              {words.steps[step.key]}
              <span className="sr-only">{step.done ? words.done : ""}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ViewAll({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-8 items-center gap-2 rounded-control px-1 text-sm text-foreground underline underline-offset-3 transition-colors hover:text-accent-soft sm:text-[0.95rem] pointer-coarse:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {children}
      <ArrowRight aria-hidden="true" className="size-[18px] rtl:rotate-180" />
    </Link>
  );
}

function Returning({ home }: { home: Home }) {
  const words = useMessages().home;
  const recent = new Map(home.projects.map((project) => [project.id, project]));
  // Keep the server's priorities, including work on projects older than the recent list.
  const priority = new Set(home.continue_items.map((item) => item.project_id));
  const others = home.projects.filter((project) => !priority.has(project.id));
  // Find Clips and Auto Edit start from a project's moments: the most recent project with a video.
  const withSource = home.projects.find((p) => p.source);
  const momentsHref = withSource ? `/projects/${withSource.id}/clips` : null;
  return (
    <div>
      <CreateBox momentsHref={momentsHref} />

      <GettingStarted home={home} />

      <section className="gallery-shelf" aria-labelledby="projects-heading">
        <SectionHeader
          id="projects-heading"
          title={home.continue_items.length ? words.continueTitle : words.recentProjects}
          actions={<ViewAll href="/projects">{home.project_count > home.projects.length ? words.viewAllCount(home.project_count) : words.viewAllProjects}</ViewAll>}
        />
        <ul className="grid grid-cols-1 gap-x-4 gap-y-6 min-[500px]:grid-cols-2 min-[720px]:grid-cols-3">
          {home.continue_items.map((item) => {
            const project = recent.get(item.project_id);
            return project ? (
              <ProjectCard gallery key={project.id} project={project} summary={project} action={item} />
            ) : (
              <li key={item.project_id}>
                <Link href={item.href} className="flex h-full flex-col justify-center gap-2 rounded-card border border-border bg-surface p-5 hover:border-accent/50">
                  <span className="font-semibold break-words">{item.project_name}</span>
                  <span className="text-sm text-muted">{item.description}</span>
                  <span className="text-sm text-accent-soft">{item.cta ?? item.title}</span>
                </Link>
              </li>
            );
          })}
          {others.map((project) => <ProjectCard gallery key={project.id} project={project} summary={project} />)}
        </ul>
      </section>

      <section className="gallery-shelf" aria-labelledby="shorts-heading">
        <SectionHeader
          id="shorts-heading"
          title={words.recentShorts}
          description={home.recent_shorts.length ? undefined : words.shortsEmpty}
          actions={home.recent_shorts.length ? <ViewAll href="/shorts">{words.viewAllShorts}</ViewAll> : null}
        />
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 xl:grid-cols-8 xl:gap-4">
          {home.recent_shorts.map((short) => (
            <ShortTile key={short.edit_id} short={short} />
          ))}
          <CreateTile home={home} />
        </ul>
      </section>
      <div className="border-t border-border pt-6"><Tools momentsHref={momentsHref} /></div>
    </div>
  );
}

/** Home: continue working, recent projects and Shorts — or a welcome on the first visit. */
export function HomeView() {
  const words = useMessages().home;
  const { data, error, loading, reload } = useApi(getHome);
  if (loading && !data) {
    return (
      <div role="status" aria-label={words.loading} className="space-y-10">
        <Skeleton className="h-12 w-80" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-44 rounded-card" />
          <Skeleton className="h-44 rounded-card" />
          <Skeleton className="h-44 rounded-card" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-40 rounded-card" />
          <Skeleton className="h-40 rounded-card" />
          <Skeleton className="h-40 rounded-card" />
        </div>
      </div>
    );
  }
  if (error || !data) return <ErrorState title={words.loadFailed} message={error ?? words.tryAgainText} onRetry={reload} />;
  return (
    <>
      {/* Nothing once the address is confirmed, or when this server cannot send email. */}
      <div className="mb-6 empty:hidden">
        <EmailStatus compact />
      </div>
      {data.project_count === 0 ? <Welcome /> : <Returning home={data} />}
    </>
  );
}

