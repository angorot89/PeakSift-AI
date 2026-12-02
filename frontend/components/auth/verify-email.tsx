"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { InlineAlert } from "@/components/ui/inline-alert";
import { errorMessage } from "@/lib/api";
import { verifyEmail } from "@/lib/auth";
import { resetTokenFrom } from "@/lib/reset-link";

/** Confirms the address with the link from the email: the secret is read from the address's
 * fragment once, removed from the address bar, and sent to the server. */
export function VerifyEmail() {
  const { user, refresh } = useAuth();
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
        Confirming your email…
      </p>
    );
  }
  if (state === "done") {
    return (
      <div className="space-y-5">
        <InlineAlert tone="info" title="Your email is confirmed">
          Thank you. Password reset links will reach you at this address.
        </InlineAlert>
        <Link href={user ? "/home" : "/login"} className="block text-sm font-medium text-foreground underline-offset-4 hover:underline">
          {user ? "Go to PeakSift" : "Log in"}
        </Link>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <InlineAlert tone="warning" title={state === "incomplete" ? "This link isn't complete" : "That didn't work"}>
        {state === "incomplete" ? "Open the link from the email exactly as it arrived." : state}
      </InlineAlert>
      <Link href={user ? "/settings#account-email" : "/login"} className="block text-sm font-medium text-foreground underline-offset-4 hover:underline">
        {user ? "Send a new link from Settings" : "Log in to send a new link"}
      </Link>
    </div>
  );
}
