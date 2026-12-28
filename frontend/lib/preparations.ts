import { apiFetch, postJson } from "@/lib/api";
import type { RecipeName } from "@/lib/auto-edit";
import type { DraftOptions, Preparation } from "@/lib/preparation-rules";

const base = (project: string, video: string) => `/projects/${project}/videos/${video}/preparations`;

type Request = DraftOptions & {
  batch_id: string;
  candidate_ids: string[];
  recipe: RecipeName | null;
  template_id: string | null;
  music_asset_id?: string | null;
  use_performance_context?: boolean;
};

export const prepare = (project: string, video: string, request: Request) =>
  postJson<Preparation[]>(base(project, video), request);

export const preparations = (project: string, video: string, query: { run_id: string } | { candidate_id: string } | { batch_id: string }) =>
  apiFetch<Preparation[]>(`${base(project, video)}?${new URLSearchParams(query)}`);
