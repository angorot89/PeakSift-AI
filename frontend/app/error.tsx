"use client";

import { ErrorView } from "@/components/app/error-view";

/** A public page (landing, guides, legal) that threw. */
export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-background">
      <ErrorView error={error} retry={retry} home="/" />
    </main>
  );
}
