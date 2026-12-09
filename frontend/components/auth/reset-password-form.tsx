"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { InlineAlert } from "@/components/ui/inline-alert";
import { errorMessage } from "@/lib/api";
import { confirmPasswordReset, MIN_PASSWORD_LENGTH } from "@/lib/auth";
import { resetTokenFrom } from "@/lib/reset-link";

/** Choose a new password with the link from the email. The secret is read from the address's
 * fragment and then removed from the address bar (it never reaches a server log). */
export function ResetPasswordForm() {
  const router = useRouter();
  const m = useMessages();
  const words = m.auth.reset;
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const found = resetTokenFrom(window.location.hash);
    if (found) window.history.replaceState(null, "", window.location.pathname);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the address on arrival
    setToken(found);
  }, []);

  const tooShort = next.length > 0 && next.length < MIN_PASSWORD_LENGTH;
  const mismatch = again.length > 0 && again !== next;
  const ready = !!token && next.length >= MIN_PASSWORD_LENGTH && again === next;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready || busy || !token) return;
    setBusy(true);
    setError(null);
    try {
      await confirmPasswordReset(token, next);
      router.replace("/login?password=reset");
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }

  if (token === undefined) return null;
  if (token === null) {
    return (
      <div className="space-y-5">
        <InlineAlert tone="warning" title={words.incompleteTitle}>
          {words.incompleteText}
        </InlineAlert>
        <Link href="/forgot-password" className="block text-sm font-medium text-foreground underline-offset-4 hover:underline">
          {words.askNew}
        </Link>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field
        id="new-password"
        label={words.newPassword}
        type="password"
        autoComplete="new-password"
        required
        value={next}
        onChange={(event) => setNext(event.target.value)}
        error={tooShort ? m.common.minPasswordLength(MIN_PASSWORD_LENGTH) : null}
        disabled={busy}
      />
      <Field
        id="new-password-again"
        label={words.newPasswordAgain}
        type="password"
        autoComplete="new-password"
        required
        value={again}
        onChange={(event) => setAgain(event.target.value)}
        error={mismatch ? words.mismatch : null}
        disabled={busy}
      />
      <FormError>{error}</FormError>
      {error ? (
        <Link href="/forgot-password" className="block text-sm font-medium text-foreground underline-offset-4 hover:underline">
          {words.askNew}
        </Link>
      ) : null}
      <Button type="submit" size="lg" className="w-full" disabled={!ready || busy}>
        {busy ? m.common.saving : words.submit}
      </Button>
    </form>
  );
}
