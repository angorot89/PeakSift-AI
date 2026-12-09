"use client";

import { Camera } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ErrorState } from "@/components/app/states";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { InlineAlert } from "@/components/ui/inline-alert";
import { Panel } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/ui/status-pill";
import { errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { connectInstagram, disconnectInstagram, getInstagramStatus, instagramOutcome } from "@/lib/instagram";
import { useApi } from "@/lib/use-api";

/**
 * Settings: the creator's Instagram professional account, through Facebook Login. Shown only
 * where this server offers Instagram.
 */
export function InstagramConnection() {
  const params = useSearchParams();
  const m = useMessages();
  const words = m.publishing;
  const w = words.instagram;
  const outcome = useMemo(() => instagramOutcome(new URLSearchParams(params.toString()), words), [params, words]);
  const { data, error, loading, reload } = useApi(getInstagramStatus);
  const [busy, setBusy] = useState<"connect" | "disconnect" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!loading && data && !data.enabled && !outcome) return null;

  async function connect() {
    setBusy("connect");
    setActionError(null);
    try {
      await connectInstagram(); // leaves the page for Meta's consent screen
    } catch (failure) {
      setActionError(errorMessage(failure));
      setBusy(null);
    }
  }

  async function disconnect() {
    setBusy("disconnect");
    setActionError(null);
    try {
      const result = await disconnectInstagram();
      setNotice(result.revoked_with_provider ? w.revoked : w.removedHere);
      setConfirming(false);
      reload();
    } catch (failure) {
      setActionError(errorMessage(failure));
    } finally {
      setBusy(null);
    }
  }

  const connection = data?.connection ?? null;
  const reconnect = connection?.status === "needs_reconnect";

  return (
    <Panel
      id="instagram"
      title={
        <span className="inline-flex items-center gap-2">
          <Camera aria-hidden="true" className="size-4 text-accent-soft" />
          Instagram
        </span>
      }
      description={w.description}
    >
      <div className="space-y-4">
        {outcome ? (
          <InlineAlert tone={outcome.ok ? "info" : "warning"} title={outcome.ok ? words.connected : words.notConnected}>
            {outcome.message}
          </InlineAlert>
        ) : null}
        {notice ? <InlineAlert tone="info" title={words.disconnected}>{notice}</InlineAlert> : null}
        {actionError ? <InlineAlert title={m.common.thatDidNotWork}>{actionError}</InlineAlert> : null}

        {loading ? (
          <div role="status" aria-label={words.loadingConnection}>
            <Skeleton className="h-16 w-full rounded-block" />
          </div>
        ) : error || !data ? (
          <ErrorState title={words.statusUnavailable} message={error ?? m.common.tryAgain} onRetry={reload} />
        ) : !data.enabled ? null : connection ? (
          <div className="flex flex-col gap-3 rounded-block border border-border bg-surface-2/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                <span dir="auto" className="break-all">{connection.account_title || w.yourAccount}</span>
                <StatusPill tone={reconnect ? "warning" : "success"}>{reconnect ? words.needsReconnecting : words.connected}</StatusPill>
              </p>
              <p className="mt-0.5 text-small text-muted">
                {reconnect ? w.noLongerAccepts : words.connectedOn(formatDate(connection.connected_at))}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {reconnect ? (
                <Button onClick={connect} disabled={busy !== null}>
                  {busy === "connect" ? w.opening : words.reconnect}
                </Button>
              ) : null}
              {confirming ? (
                <>
                  <Button variant="danger" onClick={disconnect} disabled={busy !== null}>
                    {busy === "disconnect" ? words.disconnecting : words.yesDisconnect}
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirming(false)} disabled={busy !== null}>
                    {words.keepIt}
                  </Button>
                </>
              ) : (
                <Button variant="secondary" onClick={() => setConfirming(true)} disabled={busy !== null}>
                  {words.disconnect}
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-block border border-dashed border-border-strong p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-pretty text-muted">
              {w.noAccount}
            </p>
            <Button onClick={connect} disabled={busy !== null} className="shrink-0">
              {busy === "connect" ? w.opening : w.connect}
            </Button>
          </div>
        )}
        {confirming ? (
          <p className="text-small text-muted">
            {w.disconnectText}
          </p>
        ) : null}
      </div>
    </Panel>
  );
}
