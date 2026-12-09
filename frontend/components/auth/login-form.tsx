"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { useMessages } from "@/components/i18n/i18n-provider";
import { useRedirectWhenAuthenticated } from "@/components/auth/use-redirect-when-authenticated";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { ApiError, errorMessage } from "@/lib/api";
import { login } from "@/lib/auth";

export function LoginForm() {
  const { setUser } = useAuth();
  const m = useMessages();
  const words = m.auth.login;
  useRedirectWhenAuthenticated();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError(words.missing);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      // On success the auth state flips and useRedirectWhenAuthenticated navigates.
      setUser(await login({ email: email.trim(), password }));
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? words.invalid
          : errorMessage(err),
      );
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <Field
        id="email"
        label={m.common.email}
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <div className="space-y-1.5">
        <Field
          id="password"
          label={m.common.password}
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Link href="/forgot-password" className="inline-flex min-h-6 items-center text-sm text-muted underline-offset-4 hover:text-foreground hover:underline pointer-coarse:min-h-11">
          {words.forgot}
        </Link>
      </div>
      <FormError>{error}</FormError>
      <Button type="submit" size="lg" className="w-full" disabled={submitting}>
        {submitting ? words.submitting : words.submit}
      </Button>
    </form>
  );
}
