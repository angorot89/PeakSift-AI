"use client";

import { ErrorView } from "@/components/app/error-view";

/** A page inside the workspace that threw: the shell stays, the page says so. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorView error={error} retry={retry} />;
}
