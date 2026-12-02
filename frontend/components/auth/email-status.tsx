"use client";

import { MailCheck, MailWarning } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { ApiError, errorMessage } from "@/lib/api";
import { getMailAvailability, resendVerification } from "@/lib/auth";
import { useApi } from "@/lib/use-api";

/**
 * The creator's email address and whether it is confirmed, with "Email me a link" while it is not
 * (accounts made before confirmation existed never got one, so the words never assume a link).
 * `compact` is the quiet note on Home (nothing at all once confirmed, or when this server cannot
 * send email); the full form is Settings → Email.
 */
export function EmailStatus({ compact = false }: { compact?: boolean }) {
  const { user, refresh } = useAuth();
  const { data: mail } = useApi(getMailAvailability);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  if (!user) return null;
  const confirmed = !!user.email_verified;
  const canSend = mail?.available === true;
  if (compact && (confirmed || !canSend)) return null;

  async function send() {
    setBusy(true);
    setNote(null);
    try {
      const answer = await resendVerification();
      setNote(`${answer.detail} Check ${user?.email}.`);
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 409) await refresh();
      setNote(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={`flex flex-col gap-3 rounded-block border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
        confirmed ? "border-border bg-surface-2" : "border-warning/40 bg-warning/[0.06]"
      }`}
    >
      <div className="min-w-0 text-sm">
        <p className="flex items-center gap-2 font-medium text-foreground">
          {confirmed ? (
            <MailCheck aria-hidden="true" className="size-4 shrink-0 text-emerald-300" />
          ) : (
            <MailWarning aria-hidden="true" className="size-4 shrink-0 text-warning" />
          )}
          {compact ? "Confirm your email address" : <span className="break-all">{user.email}</span>}
        </p>
        <p className="mt-0.5 text-muted">
          {confirmed
            ? "Confirmed. Password reset links are sent here."
            : canSend
              ? `Confirm ${compact ? user.email : "it"} with the link we email you, so password reset links reach you.`
              : "Not confirmed. This server can't send email yet."}
        </p>
        {note ? (
          <p className="mt-1 text-muted" role="status">
            {note}
          </p>
        ) : null}
      </div>
      {!confirmed && canSend ? (
        <Button variant="secondary" size="sm" className="shrink-0" onClick={() => void send()} disabled={busy}>
          {busy ? "Sending…" : "Email me a link"}
        </Button>
      ) : null}
    </div>
  );
}
