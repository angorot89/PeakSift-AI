"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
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
        <InlineAlert tone="warning" title="This link isn't complete">
          Open the link from the email exactly as it arrived, or ask for a new one.
        </InlineAlert>
        <Link href="/forgot-password" className="block text-sm font-medium text-foreground underline-offset-4 hover:underline">
          Ask for a new link
        </Link>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field
        id="new-password"
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        value={next}
        onChange={(event) => setNext(event.target.value)}
        error={tooShort ? `Use at least ${MIN_PASSWORD_LENGTH} characters.` : null}
        disabled={busy}
      />
      <Field
        id="new-password-again"
        label="New password again"
        type="password"
        autoComplete="new-password"
        required
        value={again}
        onChange={(event) => setAgain(event.target.value)}
        error={mismatch ? "The two passwords are different." : null}
        disabled={busy}
      />
      <FormError>{error}</FormError>
      {error ? (
        <Link href="/forgot-password" className="block text-sm font-medium text-foreground underline-offset-4 hover:underline">
          Ask for a new link
        </Link>
      ) : null}
      <Button type="submit" size="lg" className="w-full" disabled={!ready || busy}>
        {busy ? "Saving…" : "Save new password"}
      </Button>
    </form>
  );
}
