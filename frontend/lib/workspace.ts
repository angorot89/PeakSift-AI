import { apiFetch } from "@/lib/api";
import type { Recording } from "@/lib/recordings";
import type { Renders } from "@/lib/render-bar";
import type { Home, ProjectSummary } from "@/lib/workspace-rules";

export * from "@/lib/workspace-rules";

export const getHome = () => apiFetch<Home>("/workspace/home");
export const getRecordings = () => apiFetch<Recording[]>("/workspace/recordings");
export const getProjectSummary = (projectId: string) => apiFetch<ProjectSummary>(`/projects/${projectId}/summary`);
export const getRenders = () => apiFetch<Renders>("/workspace/renders");
