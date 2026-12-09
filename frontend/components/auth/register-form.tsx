"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { useLocale, useMessages } from "@/components/i18n/i18n-provider";
import { useRedirectWhenAuthenticated } from "@/components/auth/use-redirect-when-authenticated";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { InlineAlert } from "@/components/ui/inline-alert";
import { ApiError, errorMessage } from "@/lib/api";
import { checkInvite, getSignupMode, register } from "@/lib/auth";
import type { Messages } from "@/lib/i18n/messages";
import { inviteFrom, signupView, type SignupMode } from "@/lib/signup-rules";

const MIN_PASSWORD_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FieldErrors = { email?: string; password?: string; confirm?: string };

function validate(email: string, password: string, confirm: string, m: Messages): FieldErrors {
  const words = m.auth.register;
  const errors: FieldErrors = {};
  if (!email) errors.email = words.enterEmail;
  else if (!EMAIL_PATTERN.test(email)) errors.email = words.invalidEmail;
  if (!password) errors.password = words.choosePassword;
  else if (password.length < MIN_PASSWORD_LENGTH) errors.password = m.common.minPasswordLength(MIN_PASSWORD_LENGTH);
  if (confirm !== password) errors.confirm = words.mismatch;
  return errors;
}

export function RegisterForm() {
  const { setUser } = useAuth();
  const m = useMessages();
  const words = m.auth.register;
  const { locale } = useLocale();
  useRedirectWhenAuthenticated();

  // Who can sign up, and the invite link's address when sign-ups are invite-only.
  const [mode, setMode] = useState<SignupMode | null>(null);
  const [invite, setInvite] = useState<string | null>(null);
  const [invited, setInvited] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    const found = inviteFrom(window.location.hash);
    getSignupMode()
      .catch(() => "open" as const) // the server still decides when the form is sent
      .then((current) => {
        if (cancelled) return;
        setInvite(found);
        setMode(current);
        if (current !== "invite" || !found) return;
        checkInvite(found)
          .then((address) => !cancelled && setInvited(address))
          .catch(() => !cancelled && setInvited(null));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const view = signupView(mode, invite, invited);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<React.ReactNode>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedEmail = view.kind === "form" && view.email ? view.email : email.trim();
    const errors = validate(trimmedEmail, password, confirm, m);
    setFieldErrors(errors);
    setError(null);
    if (Object.keys(errors).length) return;

    setSubmitting(true);
    try {
      // The account starts in the language this page was shown in.
      const details = { interface_language: locale, ...(view.kind === "form" && view.invite ? { invite: view.invite } : {}) };
      setUser(await register({ email: view.kind === "form" && view.email ? view.email : trimmedEmail, password, ...details }));
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError(
          <>
            {words.taken}{" "}
            <Link href="/login" className="font-medium underline underline-offset-2">
              {words.logInInstead}
            </Link>
            .
          </>,
        );
      } else {
        setError(errorMessage(err));
      }
      setSubmitting(false);
    }
  }

  if (view.kind === "loading") return <div role="status" aria-label={m.common.loading} className="h-64" />;
  if (view.kind !== "form") {
    const s = m.auth.signup;
    const [title, text] = {
      closed: [s.closedTitle, s.closedText],
      "invite-needed": [s.inviteNeededTitle, s.inviteNeededText],
      "invite-invalid": [s.inviteInvalidTitle, s.inviteInvalidText],
    }[view.kind];
    return (
      <InlineAlert tone="info" title={title}>
        {text}
      </InlineAlert>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {view.email ? <p className="text-sm text-muted">{words.inviteFor}</p> : null}
      <Field
        id="email"
        label={m.common.email}
        type="email"
        autoComplete="email"
        required
        readOnly={Boolean(view.email)}
        value={view.email ?? email}
        onChange={(e) => setEmail(e.target.value)}
        error={fieldErrors.email}
      />
      <Field
        id="password"
        label={m.common.password}
        type="password"
        autoComplete="new-password"
        required
        minLength={MIN_PASSWORD_LENGTH}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={fieldErrors.password}
      />
      <Field
        id="confirm-password"
        label={words.confirmPassword}
        type="password"
        autoComplete="new-password"
        required
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        error={fieldErrors.confirm}
      />
      <FormError>{error}</FormError>
      <Button type="submit" size="lg" className="w-full" disabled={submitting}>
        {submitting ? words.submitting : words.submit}
      </Button>
    </form>
  );
}
