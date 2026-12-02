/** What Settings → Download your data shows for the newest archive. Pure: unit-tested with node. */

export type DataExport = {
  id: string;
  status: "queued" | "building" | "ready" | "failed" | "expired";
  file_size: number | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
  expires_at: string | null;
};

/** How often to ask while an archive is being made. */
export const EXPORT_POLL_MS = 5000;

export type ExportView =
  | { kind: "none" }
  | { kind: "working"; text: string }
  | { kind: "ready"; id: string; size: number | null; until: string | null }
  | { kind: "failed"; text: string };

export function exportView(latest: DataExport | null): ExportView {
  if (!latest || latest.status === "expired") return { kind: "none" };
  if (latest.status === "queued") return { kind: "working", text: "Waiting to start" };
  if (latest.status === "building") return { kind: "working", text: "Putting your archive together" };
  if (latest.status === "ready") return { kind: "ready", id: latest.id, size: latest.file_size, until: latest.expires_at };
  return { kind: "failed", text: latest.error_message || "The archive could not be made. Try again." };
}
