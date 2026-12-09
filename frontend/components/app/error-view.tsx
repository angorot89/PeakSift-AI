"use client";

import { House, RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { useMessages } from "@/components/i18n/i18n-provider";
import { errorReference } from "@/lib/error-reference";

/**
 * What a page that stopped working shows: plain words, "Try again" (re-fetches the page) and a
 * way home. Never the error's message, which may hold details the creator should not see.
 */
export function ErrorView({ error, retry, home = "/home" }: { error: unknown; retry: () => void; home?: string }) {
  const m = useMessages();
  const words = m.ui.errorView;
  const reference = errorReference(error);
  return (
    <div role="alert" className="mx-auto flex max-w-lg flex-col items-center px-6 py-20 text-center">
      <title>{words.documentTitle}</title>
      <span className="mb-4 flex size-12 items-center justify-center rounded-block bg-surface-3 text-warning">
        <TriangleAlert aria-hidden="true" className="size-6" />
      </span>
      <h1 className="text-page font-semibold text-foreground">{words.title}</h1>
      <p className="mt-2 text-pretty text-muted">
        {home === "/" ? words.textHomePage : words.textHome}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button onClick={() => retry()}>
          <RotateCcw aria-hidden="true" />
          {m.common.tryAgain}
        </Button>
        <ButtonLink href={home} variant="secondary">
          <House aria-hidden="true" />
          {home === "/" ? words.homePage : words.home}
        </ButtonLink>
      </div>
      {reference && <p className="mt-6 text-xs text-subtle">{words.reference(reference)}</p>}
    </div>
  );
}
