import { Spinner } from "@/components/ui/progress";

/** Shown the first time another interface language's words load (no text: the language isn't
 * known to be readable yet). */
export function LanguageLoading() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-24">
      <div role="status" aria-busy="true" className="text-muted">
        <Spinner />
      </div>
    </main>
  );
}
