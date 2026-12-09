// Ask PeakSift: what the current page is about, what to suggest asking, and how answers read.
// Pure functions (unit-tested); the API calls live in copilot.ts. Words come from the interface
// catalog (English by default).

import { copilot as englishCopilot } from "./i18n/en/copilot.ts";

/** A suggested question (its words are in the catalog's `copilot.questions`). */
export type StarterKey = keyof typeof englishCopilot.questions;
export type QuestionWords = Record<StarterKey, string>;
export type PanelWords = Pick<typeof englishCopilot.panel, "lookingAtProject" | "thinking" | "charactersLeft" | "charactersOver">;

export type CopilotPage =
  | "home" | "projects" | "new_project" | "overview" | "source" | "moments" | "create"
  | "auto_edit" | "editor" | "assets" | "project_analytics" | "analytics" | "short_analytics"
  | "settings"
  | "brand";

export type CopilotScope = {
  page: CopilotPage;
  projectId: string | null;
  clipId: string | null;
  editId: string | null;
};

const ID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const PROJECT = new RegExp(`^/projects/(${ID})(?:/(source|clips|assets|analytics))?/?$`);
const CLIP = new RegExp(`^/projects/(${ID})/clips/(${ID})(?:/(create|auto-edit))?/?$`);
const SHORT_ANALYTICS = new RegExp(`^/analytics/(${ID})/?$`);
const EDIT = new RegExp(`(?:^|[?&])edit=(${ID})(?:&|$)`);

/** Where the creator is, from the address (and its query, for the editor's version). */
export function copilotScope(pathname: string, search = ""): CopilotScope {
  const none = { projectId: null, clipId: null, editId: null };
  const clip = CLIP.exec(pathname);
  if (clip) {
    const page = clip[3] === "create" ? "create" : clip[3] === "auto-edit" ? "auto_edit" : "editor";
    const edit = page === "editor" ? EDIT.exec(search) : null;
    return { page, projectId: clip[1], clipId: clip[2], editId: edit ? edit[1] : null };
  }
  const project = PROJECT.exec(pathname);
  if (project) {
    const section = project[2] as "source" | "clips" | "assets" | "analytics" | undefined;
    const page: CopilotPage = !section ? "overview" : section === "clips" ? "moments"
      : section === "analytics" ? "project_analytics" : section;
    return { ...none, page, projectId: project[1] };
  }
  if (SHORT_ANALYTICS.test(pathname)) return { ...none, page: "short_analytics" };
  if (pathname.startsWith("/analytics")) return { ...none, page: "analytics" };
  if (pathname === "/projects/new") return { ...none, page: "new_project" };
  if (pathname.startsWith("/projects")) return { ...none, page: "projects" };
  if (pathname.startsWith("/settings")) return { ...none, page: "settings" };
  if (pathname === "/brand" || pathname.startsWith("/brand/")) return { ...none, page: "brand" };
  return { ...none, page: "home" };
}

/** The conversation a page belongs to: one per project, one for the workspace. */
export function threadKey(scope: CopilotScope): string {
  return scope.projectId ?? "workspace";
}

const STARTERS: Record<CopilotPage, StarterKey[]> = {
  home: ["workNext", "bestRecent"],
  projects: ["finishFirst", "workNext"],
  new_project: ["startVideo"],
  overview: ["doNext", "shortIdeas"],
  source: ["shortIdeas", "aboutVideo"],
  moments: ["startMoment", "topPick"],
  create: ["templateFits", "autoOrHand"],
  auto_edit: ["punchyOrStory", "whyNoBroll"],
  editor: ["improveEdit", "templateInUse"],
  assets: ["bridgeVisual", "unusedVisuals"],
  project_analytics: ["projectShorts", "enoughData"],
  analytics: ["working", "enoughData"],
  short_analytics: ["thisShort", "enoughData"],
  settings: ["youtubeConnection"],
  brand: ["defaultBrand", "templateInUse"],
};

const PROJECT_PAGES: CopilotPage[] = ["overview", "source", "moments", "assets", "project_analytics"];
const NO_SOURCE: StarterKey[] = ["doNext", "startVideo"];

/** Which questions to suggest on a page — about getting started while a project has no video. */
export function starterKeys(page: CopilotPage, hasSource: boolean | null = null): StarterKey[] {
  return hasSource === false && PROJECT_PAGES.includes(page) ? NO_SOURCE : STARTERS[page];
}

/** The suggested questions for a page, in the interface language. */
export function starters(page: CopilotPage, hasSource: boolean | null = null, words: QuestionWords = englishCopilot.questions): string[] {
  return starterKeys(page, hasSource).map((key) => words[key]);
}

/** The waiting line: the context first, then the local model. */
export function waitingText(elapsedMs: number, words: PanelWords = englishCopilot.panel): string {
  return elapsedMs < 1200 ? words.lookingAtProject : words.thinking;
}

export const QUESTION_MAX = 1000;

/** Characters as the server counts them (code points: an emoji is one, not two). */
export function charCount(text: string): number {
  return [...text].length;
}

/** What to tell the creator about the length of their question, if anything. */
export function lengthNote(text: string, words: PanelWords = englishCopilot.panel): string | null {
  const left = QUESTION_MAX - charCount(text);
  if (left < 0) return words.charactersOver(-left);
  if (left <= 100) return words.charactersLeft(left);
  return null;
}
