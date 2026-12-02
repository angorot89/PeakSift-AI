/** What Settings → Storage shows. Pure: unit-tested with node. */

import { formatBytes } from "./format.ts";

export type StorageUsage = {
  used_bytes: number;
  /** null when the server sets no limit. */
  limit_bytes: number | null;
  by_kind: Record<string, number>;
};

/** From this share of the allowance on, the panel says it is almost full. */
export const NEARLY_FULL = 0.9;

const KIND_LABELS: [string, string][] = [
  ["videos", "Source videos"],
  ["shorts", "Shorts"],
  ["clips", "Clips"],
  ["audio", "Music and sounds"],
  ["visuals", "Visuals"],
];

export type StorageView = {
  summary: string;
  /** 0–100, only when there is a limit. */
  percent: number | null;
  level: "ok" | "nearly" | "full";
  note: string | null;
  rows: { label: string; size: string }[];
};

export function storageView(usage: StorageUsage): StorageView {
  const used = formatBytes(usage.used_bytes);
  const rows = KIND_LABELS.filter(([kind]) => (usage.by_kind[kind] ?? 0) > 0).map(([kind, label]) => ({
    label,
    size: formatBytes(usage.by_kind[kind]),
  }));
  if (usage.limit_bytes === null) {
    return { summary: `${used} used`, percent: null, level: "ok", note: null, rows };
  }
  const share = usage.used_bytes / usage.limit_bytes;
  const percent = Math.min(100, Math.round(share * 100));
  const summary = `${used} of ${formatBytes(usage.limit_bytes)} used`;
  if (share >= 1) {
    return {
      summary,
      percent,
      level: "full",
      note: "Your storage is full, so new uploads are refused until you make room. Shorts you render still finish. Delete Shorts, files or projects you no longer need.",
      rows,
    };
  }
  if (share >= NEARLY_FULL) {
    return {
      summary,
      percent,
      level: "nearly",
      note: `${formatBytes(usage.limit_bytes - usage.used_bytes)} left. Delete Shorts, files or projects you no longer need to make room.`,
      rows,
    };
  }
  return { summary, percent, level: "ok", note: null, rows };
}
