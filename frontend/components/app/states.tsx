"use client";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState as EmptyBlock } from "@/components/ui/empty-state";
import { InlineAlert } from "@/components/ui/inline-alert";
import { Spinner } from "@/components/ui/progress";
import { useMessages } from "@/components/i18n/i18n-provider";

/** Context-specific loading line ("Loading transcript…"), never a bare "Loading…". */
export function LoadingState({ label }: { label: string }) {
  return (
    <div role="status" className="flex items-center gap-2.5 py-1 text-sm text-muted">
      <Spinner />
      {label}
    </div>
  );
}

export function ErrorState({
  message,
  title,
  onRetry,
}: {
  message: string;
  title?: string;
  onRetry?: () => void;
}) {
  const m = useMessages();
  return (
    <InlineAlert
      title={title ?? m.common.somethingWentWrong}
      action={
        onRetry ? (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            {m.common.tryAgain}
          </Button>
        ) : undefined
      }
    >
      {message}
    </InlineAlert>
  );
}

export function EmptyState(props: {
  icon?: LucideIcon;
  title: string;
  description: ReactNode;
  action?: ReactNode;
  compact?: boolean;
}) {
  return <EmptyBlock {...props} />;
}
