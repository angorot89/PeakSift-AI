import { apiFetch } from "@/lib/api";
import type { StorageUsage } from "@/lib/storage-usage-rules";

export * from "@/lib/storage-usage-rules";

/** How much of the creator's storage allowance is used. */
export const getStorageUsage = () => apiFetch<StorageUsage>("/me/storage");
