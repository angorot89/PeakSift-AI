"use client";

import { LayoutGrid, List } from "lucide-react";
import { useMessages } from "@/components/i18n/i18n-provider";

export type Layout = "grid" | "list";

export function LayoutPicker({ value, onChange }: { value: Layout; onChange: (layout: Layout) => void }) {
  const words = useMessages().shorts.library;
  return (
    <div role="group" aria-label={words.layout} className="inline-flex shrink-0 rounded-control border border-border bg-surface p-0.5">
      {([["grid", LayoutGrid], ["list", List]] as const).map(([layout, Icon]) => (
        <button
          key={layout}
          type="button"
          aria-pressed={layout === value}
          aria-label={words[layout]}
          title={words[layout]}
          onClick={() => onChange(layout)}
          className={`flex size-[34px] items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:size-11 ${layout === value ? "bg-accent/15 text-accent-soft" : "text-muted hover:text-foreground"}`}
        >
          <Icon aria-hidden="true" className="size-4" />
        </button>
      ))}
    </div>
  );
}
