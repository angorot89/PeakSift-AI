/** Undo and redo for the editor's settings: a history of whole snapshots (the settings the
 * editor renders from), never of individual setters. Changes that arrive in quick succession —
 * typing a hook, dragging a slider or a timeline item — merge into one step. Pure: unit-tested
 * with node. */

export const HISTORY_LIMIT = 100;
/** Changes closer together than this are one step. */
export const MERGE_WITHIN_MS = 600;

export type History<T> = {
  past: { value: T; key: string }[];
  present: { value: T; key: string };
  future: { value: T; key: string }[];
  /** When the present step was last changed (merging), in ms. */
  at: number;
};

/** A new history whose only state is `value` (nothing to undo). */
export function startHistory<T>(value: T, key: string): History<T> {
  return { past: [], present: { value, key }, future: [], at: Number.NEGATIVE_INFINITY };
}

/** The history after a change to `value`. A change within `MERGE_WITHIN_MS` of the last one
 * updates the current step; otherwise the current step moves to the past. Either way, redo is
 * no longer possible. */
export function recordChange<T>(history: History<T>, value: T, key: string, now: number): History<T> {
  if (key === history.present.key) return history;
  if (now - history.at < MERGE_WITHIN_MS && history.past.length > 0) {
    return { ...history, present: { value, key }, future: [], at: now };
  }
  const past = [...history.past, history.present].slice(-HISTORY_LIMIT);
  return { past, present: { value, key }, future: [], at: now };
}

/** One step back (the same history when there is nothing to undo). The next change starts a new
 * step rather than merging into the restored one. */
export function undo<T>(history: History<T>): History<T> {
  const previous = history.past.at(-1);
  if (!previous) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
    at: Number.NEGATIVE_INFINITY,
  };
}

/** One step forward again (the same history when there is nothing to redo). */
export function redo<T>(history: History<T>): History<T> {
  const [next, ...rest] = history.future;
  if (!next) return history;
  return { past: [...history.past, history.present], present: next, future: rest, at: Number.NEGATIVE_INFINITY };
}

export const canUndo = (history: History<unknown> | null) => !!history && history.past.length > 0;
export const canRedo = (history: History<unknown> | null) => !!history && history.future.length > 0;

/** Which keyboard shortcut an event is: ⌘Z / Ctrl+Z undo, ⇧⌘Z / Ctrl+Shift+Z / Ctrl+Y redo.
 * Inside a text field the browser's own undo of the typing wins (null). */
export function historyShortcut(
  event: { key: string; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean },
  inTextField: boolean,
): "undo" | "redo" | null {
  if (inTextField || event.altKey || !(event.metaKey || event.ctrlKey)) return null;
  const key = event.key.toLowerCase();
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  if (key === "y" && event.ctrlKey && !event.metaKey) return "redo";
  return null;
}
