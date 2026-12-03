"use client";

import "./globals.css";
import { ErrorView } from "@/components/app/error-view";

/** The root layout itself threw: this replaces the whole document (and the layout's fonts), so it
 * brings its own. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-background text-foreground" style={{ fontFamily: "system-ui, sans-serif" }}>
        <main className="flex flex-1 items-center justify-center">
          <ErrorView error={error} retry={retry} home="/" />
        </main>
      </body>
    </html>
  );
}
