"use client";

import { FolderPlus, Plus } from "lucide-react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { PageHeader } from "@/components/app/page-header";
import { ProjectList } from "@/components/app/project-list";
import { EmptyState, ErrorState } from "@/components/app/states";
import { ButtonLink } from "@/components/ui/button-link";
import { Skeleton } from "@/components/ui/skeleton";
import { listProjects } from "@/lib/projects";
import { useApi } from "@/lib/use-api";

export function ProjectsView() {
  const words = useMessages().home.projects;
  const { data: projects, error, loading, reload } = useApi(listProjects);

  return (
    <>
      <PageHeader
        title={words.title}
        description={words.description}
        action={
          <ButtonLink href="/projects/new">
            <Plus aria-hidden="true" />
            {words.newProject}
          </ButtonLink>
        }
      />

      {loading ? (
        <div role="status" aria-label={words.loading} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-[76px] rounded-block" />
          ))}
        </div>
      ) : error ? (
        <ErrorState title={words.loadFailed} message={error} onRetry={reload} />
      ) : projects && projects.length > 0 ? (
        <ProjectList projects={projects} />
      ) : (
        <EmptyState
          icon={FolderPlus}
          title={words.emptyTitle}
          description={words.emptyText}
          action={<ButtonLink href="/projects/new">{words.createFirst}</ButtonLink>}
        />
      )}
    </>
  );
}
