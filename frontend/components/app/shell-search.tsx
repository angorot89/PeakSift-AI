"use client";

import { Search } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { shortcutLabel } from "@/lib/command-menu";

/** Whether this is a Mac (⌘K rather than Ctrl K); null while rendering on the server. */
export function useIsMac(): boolean | null {
  return useSyncExternalStore(
    () => () => undefined,
    () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent),
    () => null,
  );
}

/** Shared command menu, available in the sidebar even when it is collapsed. */
export function ShellSearch({ open, collapsed }: { open: () => void; collapsed: boolean }) {
  const m = useMessages();
  const mac = useIsMac();
  return (
    <button
      type="button"
      onClick={open}
      aria-haspopup="dialog"
      aria-keyshortcuts={mac === null ? undefined : mac ? "Meta+K" : "Control+K"}
      title={m.ui.shellSearch}
      aria-label={m.ui.shellSearch}
      className={`flex h-10 w-full min-w-0 shrink-0 items-center gap-2.5 rounded-control border border-border bg-transparent px-3 text-sm text-muted transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:h-11 ${collapsed ? "justify-center" : ""}`}
    >
      <Search aria-hidden="true" className="size-[18px] shrink-0 text-foreground" />
      <span className={collapsed ? "sr-only" : "min-w-0 flex-1 truncate text-start"}>{m.shell.search}<span className="min-[860px]:max-[1150px]:hidden"> PeakSift</span></span>
      {!collapsed && mac !== null ? (
        <kbd aria-hidden="true" className="rounded bg-surface-3 px-1.5 py-0.5 font-sans text-xs text-subtle">
          {shortcutLabel(mac)}
        </kbd>
      ) : null}
    </button>
  );
}
