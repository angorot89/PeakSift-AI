"use client";

import { BarChart3, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { InlineAlert } from "@/components/ui/inline-alert";
import { errorMessage } from "@/lib/api";
import {
  accessState,
  deleteCollectedMetrics,
  startAnalyticsConnection,
  type AnalyticsAccess,
} from "@/lib/performance";
import { isGoogleConsentUrl } from "@/lib/publishing";

/** Starts the explicit, read-only analytics upgrade in Google's consent screen. */
export function ConnectAnalyticsButton({ label }: { label?: string }) {
  const m = useMessages();
  const words = m.analytics.access;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function connect() {
    setBusy(true);
    setError(null);
    try {
      const { authorization_url } = await startAnalyticsConnection();
      if (!isGoogleConsentUrl(authorization_url)) throw new Error(words.unexpectedAddress);
      window.location.assign(authorization_url); // Google sends the browser back to /settings
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button onClick={connect} disabled={busy}>
        <BarChart3 aria-hidden="true" />
        {busy ? words.openingGoogle : (label ?? words.connect)}
      </Button>
      {error ? <InlineAlert title={m.common.thatDidNotWork}>{error}</InlineAlert> : null}
    </div>
  );
}

/** What analytics access means, in plain words: read-only, opt-in, separate from publishing. */
export function AnalyticsPermissionNote() {
  const words = useMessages().analytics.access;
  return (
    <ul className="space-y-1.5 text-sm text-muted">
      <li className="flex gap-2">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-emerald-300" />
        {words.readOnly}
      </li>
      <li className="flex gap-2">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-emerald-300" />
        {words.onlyPeakSift}
      </li>
      <li className="flex gap-2">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-emerald-300" />
        {words.publishingKeeps}
      </li>
    </ul>
  );
}

/** Everything a creator sees before analytics is ready, per access state. */
export function AnalyticsAccessGate({ access }: { access: AnalyticsAccess }) {
  const words = useMessages().analytics.access;
  const state = accessState(access);
  if (state === "disabled") {
    return (
      <InlineAlert tone="info" title={words.disabledTitle}>
        {words.disabledText}
      </InlineAlert>
    );
  }
  if (state === "not_connected" || state === "reconnect") {
    return (
      <InlineAlert
        tone="info"
        title={state === "reconnect" ? words.reconnectTitle : words.connectTitle}
        action={<ButtonLink href="/settings" variant="secondary" size="sm">{words.openSettings}</ButtonLink>}
      >
        {words.usesConnection}
        {state === "reconnect" ? words.noLongerAccepted : words.noAccount}
      </InlineAlert>
    );
  }
  return (
    <div className="space-y-4 rounded-block border border-border bg-surface-2 px-4 py-4">
      <div>
        <p className="font-medium text-foreground">{words.upgradeTitle}</p>
        <p className="mt-0.5 text-sm text-muted">{words.upgradeText}</p>
      </div>
      <AnalyticsPermissionNote />
      <ConnectAnalyticsButton />
    </div>
  );
}

/** Delete what PeakSift collected, after an explicit second confirmation. */
export function DeleteCollectedMetrics() {
  const m = useMessages();
  const words = m.analytics.access;
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      const deleted = await deleteCollectedMetrics();
      setResult(words.deleted(deleted.days, deleted.snapshots));
      setConfirming(false);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      {confirming ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <p className="text-sm text-muted">{words.deleteConfirm}</p>
          <div className="flex gap-2">
            <Button variant="danger" size="sm" onClick={remove} disabled={busy}>
              {busy ? words.deleting : words.deleteMetrics}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} disabled={busy}>
              {m.common.cancel}
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => setConfirming(true)}>
          {words.deleteCollected}
        </Button>
      )}
      {result ? <p className="text-xs text-muted">{result}</p> : null}
      {error ? <InlineAlert title={m.common.thatDidNotWork}>{error}</InlineAlert> : null}
    </div>
  );
}
