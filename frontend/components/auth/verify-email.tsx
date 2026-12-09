"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { useMessages } from "@/components/i18n/i18n-provider";
import { InlineAlert } from "@/components/ui/inline-alert";
import { errorMessage } from "@/lib/api";
import { verifyEmail } from "@/lib/auth";
import { resetTokenFrom } from "@/lib/reset-link";

/** Confirms the address with the link from the email: the secret is read from the address's
 * fragment once, removed from the address bar, and sent to the server. */
export function VerifyEmail() {
  const { user, refresh } = useAuth();
  const words = useMessages().auth.verify;
  const [state, setState] = useState<"working" | "done" | "incomplete" | string>("working");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const token = resetTokenFrom(window.location.hash);
    if (token) window.history.replaceState(null, "", window.location.pathname);
    if (!token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the address on arrival
      setState("incomplete");
      return;
    }
    verifyEmail(token)
      .then(async () => {
        setState("done");
        await refresh();
      })
      .catch((failure: unknown) => setState(errorMessage(failure)));
  }, [refresh]);

  if (state === "working") {
    return (
      <p role="status" className="text-muted">
        {words.working}
      </p>
    );
  }
  if (state === "done") {
    return (
      <div className="space-y-5">
        <InlineAlert tone="info" title={words.doneTitle}>
          {words.doneText}
        </InlineAlert>
        <Link href={user ? "/home" : "/login"} className="block text-sm font-medium text-foreground underline-offset-4 hover:underline">
          {user ? words.goToApp : words.logIn}
        </Link>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <InlineAlert tone="warning" title={state === "incomplete" ? words.incompleteTitle : words.failedTitle}>
        {state === "incomplete" ? words.incompleteText : state}
      </InlineAlert>
      <Link href={user ? "/settings#account-email" : "/login"} className="block text-sm font-medium text-foreground underline-offset-4 hover:underline">
        {user ? words.sendFromSettings : words.logInToSend}
      </Link>
    </div>
  );
}
