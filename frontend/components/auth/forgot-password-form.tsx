"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { InlineAlert } from "@/components/ui/inline-alert";
import { ApiError, errorMessage } from "@/lib/api";
import { getPasswordResetAvailability, requestPasswordReset } from "@/lib/auth";
import { useApi } from "@/lib/use-api";

/** Ask for a reset link by email. The answer never says whether an account exists. */
export function ForgotPasswordForm() {
  const { data: availability } = useApi(getPasswordResetAvailability);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || busy) {
      setError("Enter the email you signed up with.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const answer = await requestPasswordReset(email.trim());
      setSent(answer.detail);
    } catch (failure) {
      setError(failure instanceof ApiError && failure.status === 503 ? unavailable : errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  if (availability && !availability.available) {
    return (
      <InlineAlert tone="info" title="Resetting by email isn't set up yet">
        This server can&apos;t send emails yet, so a password can&apos;t be reset from here. Ask the person who runs
        PeakSift for you to help.
      </InlineAlert>
    );
  }
  if (sent) {
    return (
      <div className="space-y-5">
        <InlineAlert tone="info" title="Check your email">
          {sent} It works once, for a short time. If nothing arrives in a few minutes, look in your spam folder.
        </InlineAlert>
        <Link href="/login" className="block text-sm font-medium text-foreground underline-offset-4 hover:underline">
          Back to log in
        </Link>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        disabled={busy}
      />
      <FormError>{error}</FormError>
      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {busy ? "Sending…" : "Email me a link"}
      </Button>
    </form>
  );
}

const unavailable = "Resetting by email isn't set up on this server yet.";
