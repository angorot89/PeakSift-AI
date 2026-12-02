import { API_URL, apiFetch, postJson } from "@/lib/api";
import { exportView, type DataExport } from "@/lib/data-export-rules";

export * from "@/lib/data-export-rules";
export { exportView };

/** The newest "download your data" archive, or null. */
export const getLatestExport = () => apiFetch<DataExport | null>("/me/exports/latest");
/** Start an archive (or get the one already being made). */
export const startExport = () => postJson<DataExport>("/me/exports", undefined);
/** The archive's owner-checked download address. */
export const exportDownloadUrl = (id: string) => `${API_URL}/me/exports/${id}/download`;
