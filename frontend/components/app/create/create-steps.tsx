"use client";

import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { useMessages } from "@/components/i18n/i18n-provider";

export const CREATE_STEPS = ["start", "style", "review", "render"] as const;

/** Where the creator is in making a Short: Start → Style → Review → Render. */
export function CreateHeader({ title, step, children }: { title: string; step: number; children?: ReactNode }) {
  return (
    <header className="mb-5 space-y-3">
      {children ? <div className="flex flex-wrap items-center justify-between gap-2">{children}</div> : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        <CreateSteps current={step} />
      </div>
    </header>
  );
}

export function CreateSteps({ current }: { current: number }) {
  const words = useMessages().project.createSteps;
  return (
    <ol aria-label={words.label} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-small">
      {CREATE_STEPS.map((step, index) => {
        const done = index < current;
        const now = index === current;
        return (
          <li key={step} aria-current={now ? "step" : undefined} className="flex items-center gap-2">
            <span
              className={`flex size-6 items-center justify-center rounded-full text-caption font-semibold ${
                done ? "bg-success/15 text-emerald-200" : now ? "bg-accent text-background" : "bg-surface-3 text-subtle"
              }`}
            >
              {done ? <Check aria-hidden="true" className="size-3" strokeWidth={3} /> : index + 1}
            </span>
            {/* On phones only the current step is named; the numbers carry the rest. */}
            <span className={now ? "font-medium text-foreground" : `max-sm:sr-only ${done ? "text-muted" : "text-subtle"}`}>
              {words.steps[step]}
              <span className="sr-only">{done ? words.done : now ? words.current : ""}</span>
            </span>
            {index < CREATE_STEPS.length - 1 ? <span aria-hidden="true" className="h-px w-4 bg-border-strong sm:w-8" /> : null}
          </li>
        );
      })}
    </ol>
  );
}
