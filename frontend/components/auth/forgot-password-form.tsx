"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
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
  const m = useMessages();
  const words = m.auth.forgot;
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || busy) {
      setError(words.enterEmail);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (failure) {
      setError(failure instanceof ApiError && failure.status === 503 ? words.unavailable : errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  if (availability && !availability.available) {
    return (
      <InlineAlert tone="info" title={words.notSetUpTitle}>
        {words.notSetUpText}
      </InlineAlert>
    );
  }
  if (sent) {
    return (
      <div className="space-y-5">
        <InlineAlert tone="info" title={words.checkEmail}>
          {words.sent} {words.sentHint}
        </InlineAlert>
        <Link href="/login" className="block text-sm font-medium text-foreground underline-offset-4 hover:underline">
          {words.backToLogIn}
        </Link>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field
        id="email"
        label={m.common.email}
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        disabled={busy}
      />
      <FormError>{error}</FormError>
      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {busy ? words.submitting : words.submit}
      </Button>
    </form>
  );
}
