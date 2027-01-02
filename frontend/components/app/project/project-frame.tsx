"use client";

import { ArrowLeft, ChartNoAxesColumn, ChevronRight, Clapperboard, FolderX, Images, LayoutDashboard, MoreHorizontal, Trash2, Video } from "lucide-react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { DeleteProjectDialog } from "@/components/app/delete-project";
import { useMessages } from "@/components/i18n/i18n-provider";
import { EmptyState, ErrorState } from "@/components/app/states";
import { ButtonLink } from "@/components/ui/button-link";
import { Menu } from "@/components/ui/menu";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { PROJECT_SECTIONS, projectHref, projectLocation } from "@/lib/navigation";
import { getProject, isProjectId, type Project } from "@/lib/projects";
import { useApi } from "@/lib/use-api";

type ProjectContextValue = { project: Project; reload: () => void };
const ProjectContext = createContext<ProjectContextValue | null>(null);

/** The project every page under /projects/[id] works in (loaded once, owner-checked by the API). */
export function useProject(): ProjectContextValue {
  const value = useContext(ProjectContext);
  if (!value) throw new Error("useProject outside a project");
  return value;
}

const sectionIcons = {
  overview: LayoutDashboard,
  source: Video,
  clips: Clapperboard,
  assets: Images,
  analytics: ChartNoAxesColumn,
};

/** The project's sections as tabs: always visible, so the creator knows where they are. */
function ProjectTabs({ projectId, compact }: { projectId: string; compact: boolean }) {
  const words = useMessages().project.frame;
  const pathname = usePathname();
  const location = projectLocation(pathname);
  const activeTab = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const tab = activeTab.current;
    const nav = tab?.closest("nav");
    if (!tab || !nav || nav.scrollWidth <= nav.clientWidth) return;
    const linkBounds = tab.getBoundingClientRect();
    const navBounds = nav.getBoundingClientRect();
    if (linkBounds.left < navBounds.left || linkBounds.right > navBounds.right) {
      nav.scrollBy({ left: linkBounds.left - navBounds.left + (linkBounds.width - navBounds.width) / 2 });
    }
  }, [location?.section]);

  return (
    <nav aria-label={words.sections} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      <ul className={`flex min-w-max gap-1 ${compact ? "" : "border-b border-border"}`}>
        {PROJECT_SECTIONS.map((section) => {
          const Icon = sectionIcons[section.key];
          const active = location?.section === section.key;
          const exact = active && !location?.clipId;
          return (
            <li key={section.key}>
              <Link
                ref={active ? activeTab : undefined}
                href={projectHref(projectId, section.key)}
                aria-current={exact ? "page" : active ? "location" : undefined}
                className={`relative flex min-h-11 items-center gap-2 px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
                  active ? "font-semibold text-accent-soft" : "text-muted hover:text-foreground"
                }`}
              >
                <Icon aria-hidden="true" className="size-4" />
                {words.sectionNames[section.key]}
                {active ? (
                  <span aria-hidden="true" className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-accent" />
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Every project page: the project's name and its sections. Inside one clip (the editor, Auto
 * Edit) the header is compact so the work keeps the space; the clip page has its own title.
 */
export function ProjectFrame({ children }: { children: ReactNode }) {
  const words = useMessages().project.frame;
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const validId = isProjectId(id);
  const load = useCallback(() => {
    if (!validId) return Promise.reject(new ApiError(404, "Project not found"));
    return getProject(id);
  }, [id, validId]);
  const { data: project, error, status, loading, reload } = useApi(load);
  const inClip = !!projectLocation(pathname)?.clipId;
  const [deleting, setDeleting] = useState(false);

  if (loading && !project) {
    return (
      <div role="status" aria-label={words.loading}>
        <Skeleton className="mb-4 h-8 w-64" />
        <Skeleton className="mb-8 h-11 w-full max-w-lg" />
        <Skeleton className="h-72 w-full rounded-card" />
      </div>
    );
  }
  if (error || !project) {
    const notFound = !validId || status === 404;
    return notFound ? (
      <EmptyState
        icon={FolderX}
        title={words.notFound}
        description={words.notFoundText}
        action={
          <ButtonLink href="/projects" variant="secondary">
            {words.backToProjects}
          </ButtonLink>
        }
      />
    ) : (
      <ErrorState title={words.loadFailed} message={error ?? words.unavailable} onRetry={reload} />
    );
  }

  return (
    <ProjectContext.Provider value={{ project, reload }}>
      {inClip ? (
        <div className="mb-6 flex flex-col gap-1 border-b border-border sm:flex-row sm:items-end sm:justify-between sm:gap-6">
          <Link
            href={projectHref(project.id)}
            className="min-h-11 truncate py-2.5 text-sm font-medium text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent sm:max-w-xs"
          >
            {project.name}
          </Link>
          <ProjectTabs projectId={project.id} compact />
        </div>
      ) : (
        <div className="relative mb-5">
          <div className="mb-2 flex items-center justify-between gap-2 sm:gap-3">
            <Link
              href="/projects"
              aria-label={words.allProjects}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-control text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
              <span className="hidden sm:inline">{words.allProjects}</span>
            </Link>
            <ChevronRight aria-hidden="true" className="hidden size-4 shrink-0 text-subtle sm:block rtl:rotate-180" />
            <h1 className="min-w-0 flex-1 truncate text-xl font-semibold tracking-tight sm:text-2xl" title={project.name}>
              <bdi>{project.name}</bdi>
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              <p className="sr-only text-xs text-subtle lg:not-sr-only">
                {words.created(formatDate(project.created_at))}
              </p>
              <Menu
                label={words.actions}
                trigger={<MoreHorizontal aria-hidden="true" />}
                items={[{ label: words.delete, icon: Trash2, tone: "danger", onSelect: () => setDeleting(true) }]}
              />
            </div>
          </div>
          <ProjectTabs projectId={project.id} compact={false} />
          <DeleteProjectDialog project={project} open={deleting} onClose={() => setDeleting(false)} />
        </div>
      )}
      {children}
    </ProjectContext.Provider>
  );
}
