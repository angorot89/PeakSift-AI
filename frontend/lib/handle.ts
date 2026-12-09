/** The handle tag: the creator's @handle in a corner of the Short. Mirrors the server
 * (`clip_edit/handle.py`). Type imports only: unit-tested with node. */

export type HandleCorner = "top_left" | "top_right" | "bottom_left" | "bottom_right";
export type HandleTiming = "opening" | "whole";
export type HandleState = { on: boolean; text: string; corner: HandleCorner; timing: HandleTiming };

export const NO_HANDLE: HandleState = { on: false, text: "", corner: "top_left", timing: "opening" };
export const MAX_HANDLE_CHARS = 30;
export const OPENING_SECONDS = 3;
const HANDLE = /^[\p{L}\p{N}_.-]+$/u;

/** `@My.Channel ` → `My.Channel`. */
export const cleanHandle = (text: string) => text.trim().replace(/^@/, "").trim();

/** Why the handle cannot be used (empty, longer than `MAX_HANDLE_CHARS`, or other characters
 * than letters, digits, dots, dashes and underscores), or null. */
export type HandleProblem = "empty" | "tooLong" | "characters";
export function handleProblem(text: string): HandleProblem | null {
  const handle = cleanHandle(text);
  if (!handle) return "empty";
  if ([...handle].length > MAX_HANDLE_CHARS) return "tooLong";
  if (!HANDLE.test(handle)) return "characters";
  return null;
}

export function handleRequest(state: HandleState): { text: string; corner: HandleCorner; timing: HandleTiming } | null {
  if (!state.on || handleProblem(state.text)) return null;
  return { text: cleanHandle(state.text), corner: state.corner, timing: state.timing };
}

export const handleInvalid = (state: HandleState) => state.on && handleProblem(state.text) !== null;

/** How long the tag shows on a Short of `seconds`. */
export const handleSeconds = (timing: HandleTiming, seconds: number) => (timing === "whole" ? seconds : Math.min(OPENING_SECONDS, seconds));

export function handleFromConfiguration(configuration: Record<string, unknown> | null | undefined): HandleState {
  const section = configuration?.handle as { text?: unknown; corner?: unknown; timing?: unknown } | undefined;
  if (!section || typeof section.text !== "string") return NO_HANDLE;
  const corners: HandleCorner[] = ["top_left", "top_right", "bottom_left", "bottom_right"];
  return {
    on: true,
    text: section.text,
    corner: corners.includes(section.corner as HandleCorner) ? (section.corner as HandleCorner) : "top_left",
    timing: section.timing === "whole" ? "whole" : "opening",
  };
}

export const handleKey = (state: HandleState) => JSON.stringify(handleRequest(state));
