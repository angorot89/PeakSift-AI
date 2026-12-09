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

/** The kinds that take space, in the order the panel lists them. */
export const STORAGE_KINDS = ["videos", "shorts", "clips", "audio", "visuals"] as const;
export type StorageKind = (typeof STORAGE_KINDS)[number];

/** Sizes are formatted; the screen words them ("3.5 GB of 50.0 GB used"). */
export type StorageView = {
  used: string;
  /** null when the server sets no limit. */
  limit: string | null;
  /** 0–100, only when there is a limit. */
  percent: number | null;
  level: "ok" | "nearly" | "full";
  /** How much is left, when nearly full. */
  left: string | null;
  rows: { kind: StorageKind; size: string }[];
};

export function storageView(usage: StorageUsage): StorageView {
  const used = formatBytes(usage.used_bytes);
  const rows = STORAGE_KINDS.filter((kind) => (usage.by_kind[kind] ?? 0) > 0).map((kind) => ({
    kind,
    size: formatBytes(usage.by_kind[kind]),
  }));
  if (usage.limit_bytes === null) {
    return { used, limit: null, percent: null, level: "ok", left: null, rows };
  }
  const share = usage.used_bytes / usage.limit_bytes;
  const percent = Math.min(100, Math.round(share * 100));
  const limit = formatBytes(usage.limit_bytes);
  if (share >= 1) return { used, limit, percent, level: "full", left: null, rows };
  if (share >= NEARLY_FULL) {
    return { used, limit, percent, level: "nearly", left: formatBytes(usage.limit_bytes - usage.used_bytes), rows };
  }
  return { used, limit, percent, level: "ok", left: null, rows };
}
