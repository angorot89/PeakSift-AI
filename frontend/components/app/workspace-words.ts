"use client";

import { useMessages } from "@/components/i18n/i18n-provider";
import { currentFormatLocale } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages";
import { relativeTime, type FlowStep } from "@/lib/workspace-rules";

/** "just now", "5 min ago", "yesterday", then the date — in the interface language. */
export function useRelativeTime(): (iso: string) => string {
  const words = useMessages().ui.ago;
  return (iso) => {
    const ago = relativeTime(iso);
    switch (ago.kind) {
      case "justNow":
        return words.justNow;
      case "minutes":
        return words.minutes(ago.n);
      case "hours":
        return words.hours(ago.n);
      case "yesterday":
        return words.yesterday;
      case "days":
        return words.days(ago.n);
      default:
        return new Date(ago.iso).toLocaleDateString(currentFormatLocale(), { month: "short", day: "numeric" });
    }
  };
}

/** The line under a workflow step ("4 moments", "Transcript ready"). */
export function flowDetail(words: Messages["project"]["flow"], step: FlowStep): string {
  if (step.detail === "moments") return words.details.moments(step.count ?? 0);
  if (step.detail === "shortsReady") return words.details.shortsReady(step.count ?? 0);
  return words.details[step.detail];
}
