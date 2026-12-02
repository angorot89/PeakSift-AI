"use client";

import { KeyRound, Mail, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { EmailStatus } from "@/components/auth/email-status";
import { DataExportPanel } from "@/components/app/data-export-panel";
import { StoragePanel } from "@/components/app/storage-panel";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { Panel } from "@/components/ui/panel";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/api";
import { changePassword, deleteAccount, MIN_PASSWORD_LENGTH } from "@/lib/auth";

/** Settings → Your account: the email address (confirmed or not), the password, and deleting
 * the account and everything in it. */
export function AccountSettings() {
  return (
    <div className="mt-6 space-y-6">
      <Panel
        id="account-email"
        title={
          <span className="inline-flex items-center gap-2">
            <Mail aria-hidden="true" className="size-4 text-accent-soft" />
            Email
          </span>
        }
        description="The address you log in with. Password reset links are sent here."
      >
        <EmailStatus />
      </Panel>
      <ChangePassword />
      <StoragePanel />
      <DataExportPanel />
      <DeleteAccount />
    </div>
  );
}

function ChangePassword() {
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tooShort = next.length > 0 && next.length < MIN_PASSWORD_LENGTH;
  const mismatch = again.length > 0 && again !== next;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !current || next.length < MIN_PASSWORD_LENGTH || again !== next) return;
    setBusy(true);
    setError(null);
    try {
      await changePassword(current, next);
      setCurrent("");
      setNext("");
      setAgain("");
      toast("Password changed. Other devices were signed out.");
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel
      id="password"
      title={
        <span className="inline-flex items-center gap-2">
          <KeyRound aria-hidden="true" className="size-4 text-accent-soft" />
          Password
        </span>
      }
      description="Changing your password signs you out on every other device."
    >
      <form onSubmit={submit} className="max-w-md space-y-4">
        <Field
          id="current-password"
          label="Current password"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(event) => setCurrent(event.target.value)}
          disabled={busy}
          required
        />
        <Field
          id="new-password"
          label="New password"
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(event) => setNext(event.target.value)}
          error={tooShort ? `Use at least ${MIN_PASSWORD_LENGTH} characters.` : null}
          disabled={busy}
          required
        />
        <Field
          id="new-password-again"
          label="New password again"
          type="password"
          autoComplete="new-password"
          value={again}
          onChange={(event) => setAgain(event.target.value)}
          error={mismatch ? "The two new passwords are different." : null}
          disabled={busy}
          required
        />
        <FormError>{error}</FormError>
        <Button type="submit" disabled={busy || !current || next.length < MIN_PASSWORD_LENGTH || again !== next}>
          {busy ? "Changing…" : "Change password"}
        </Button>
      </form>
    </Panel>
  );
}

function DeleteAccount() {
  const router = useRouter();
  const { setUser } = useAuth();
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    if (busy) return;
    setPassword("");
    setError(null);
    setOpen(false);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(password);
      setUser(null);
      router.replace("/login?account=deleted");
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <Panel
      id="delete-account"
      title={
        <span className="inline-flex items-center gap-2">
          <Trash2 aria-hidden="true" className="size-4 text-rose-400" />
          Delete your account
        </span>
      }
      description="Permanently remove your account and everything PeakSift holds for it."
    >
      <div className="flex flex-col gap-4 rounded-block border border-danger/40 bg-danger/[0.06] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-prose text-sm text-pretty text-muted">
          Every project, video, transcript, clip, Short, image, sound, brand and template is deleted, connected platforms
          are disconnected, and collected analytics are removed. It cannot be undone. Videos already posted on YouTube,
          TikTok or Instagram stay there.
        </p>
        <Button variant="danger" className="shrink-0" onClick={() => setOpen(true)}>
          Delete account
        </Button>
      </div>
      <Dialog
        open={open}
        onClose={close}
        title="Delete your account?"
        description="This permanently deletes your account, all your projects and every media file. It cannot be undone."
        footer={
          <>
            <Button variant="secondary" onClick={close} disabled={busy}>
              Keep my account
            </Button>
            <Button type="submit" form={formId} variant="danger" disabled={!password || busy}>
              {busy ? "Deleting…" : "Delete permanently"}
            </Button>
          </>
        }
      >
        <form id={formId} onSubmit={submit} className="space-y-4">
          <Field
            id="delete-account-password"
            label="Your password, to confirm"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            data-autofocus
            disabled={busy}
          />
          <FormError>{error}</FormError>
        </form>
      </Dialog>
    </Panel>
  );
}
