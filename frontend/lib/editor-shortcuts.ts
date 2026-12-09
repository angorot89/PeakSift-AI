/** The editor's keyboard shortcuts: which action a key press is, and the list the "?" sheet
 * shows. Keys never fight the control that has focus: text fields keep their typing (only ⌘↵
 * works there), and buttons, sliders, tabs and timeline items keep Space and the arrow keys.
 * Pure: unit-tested with node. */
import { historyShortcut } from "./edit-history.ts";

export type ShortcutAction =
  | { type: "play" }
  | { type: "seek"; by: number }
  | { type: "tool"; index: number }
  | { type: "render" }
  | { type: "help" }
  | { type: "compare" }
  | { type: "undo" }
  | { type: "redo" };

export type KeyPress = { key: string; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean };

/** Where the key was pressed: in a text field, or on another control that uses keys itself. */
export type KeyTarget = "text" | "control" | "page";

export const TOOL_COUNT = 8;

export function editorShortcut(event: KeyPress, target: KeyTarget, toolCount = TOOL_COUNT): ShortcutAction | null {
  const command = event.metaKey || event.ctrlKey;
  if (command && !event.altKey && !event.shiftKey && event.key === "Enter") return { type: "render" };
  const history = historyShortcut(event, target === "text");
  if (history) return { type: history };
  if (target === "text" || command || event.altKey) return null;
  if (event.key === "?") return { type: "help" };
  if (event.key === "\\") return { type: "compare" };
  if (/^[1-9]$/.test(event.key) && !event.shiftKey) {
    const index = Number(event.key) - 1;
    return index < toolCount ? { type: "tool", index } : null;
  }
  const key = event.key.toLowerCase();
  if (key === "k" && !event.shiftKey) return { type: "play" };
  if (key === "j" && !event.shiftKey) return { type: "seek", by: -1 };
  if (key === "l" && !event.shiftKey) return { type: "seek", by: 1 };
  if (target === "control") return null; // Space and the arrows belong to the focused control
  if (event.key === " " && !event.shiftKey) return { type: "play" };
  if (event.key === "ArrowLeft") return { type: "seek", by: event.shiftKey ? -5 : -1 };
  if (event.key === "ArrowRight") return { type: "seek", by: event.shiftKey ? 5 : 1 };
  return null;
}

export type ShortcutGroup = "preview" | "editing";
export type ShortcutLabel =
  | "playPause"
  | "playPauseButton"
  | "seekSecond"
  | "seekFive"
  | "compare"
  | "tool"
  | "undo"
  | "redo"
  | "render"
  | "help";

/** The "?" sheet, grouped (the sheet words groups and labels). `mod` is ⌘ on a Mac, Ctrl
 * elsewhere; `names` are the Space and Shift keys in the interface language. */
export function shortcutList(
  mod: "⌘" | "Ctrl",
  names: { space: string; shift: string } = { space: "Space", shift: "Shift" },
): { group: ShortcutGroup; items: { keys: string[]; label: ShortcutLabel }[] }[] {
  const shift = mod === "⌘" ? "⇧" : names.shift;
  return [
    {
      group: "preview",
      items: [
        { keys: [names.space], label: "playPause" },
        { keys: ["K"], label: "playPauseButton" },
        { keys: ["J", "L"], label: "seekSecond" },
        { keys: ["←", "→"], label: "seekSecond" },
        { keys: [`${shift} ←`, `${shift} →`], label: "seekFive" },
        { keys: ["\\"], label: "compare" },
      ],
    },
    {
      group: "editing",
      items: [
        { keys: ["1 – 8"], label: "tool" },
        { keys: [`${mod} Z`], label: "undo" },
        { keys: [mod === "⌘" ? "⇧⌘ Z" : "Ctrl Y"], label: "redo" },
        { keys: [`${mod} ↵`], label: "render" },
        { keys: ["?"], label: "help" },
      ],
    },
  ];
}
