"use client";

import { KeyRound, Mail, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { EmailStatus } from "@/components/auth/email-status";
import { DataExportPanel } from "@/components/app/data-export-panel";
import { useMessages } from "@/components/i18n/i18n-provider";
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
  const words = useMessages().settings.account;
  return (
    <div className="mt-6 space-y-6">
      <Panel
        id="account-email"
        title={
          <span className="inline-flex items-center gap-2">
            <Mail aria-hidden="true" className="size-4 text-accent-soft" />
            {words.emailTitle}
          </span>
        }
        description={words.emailDescription}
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
  const m = useMessages();
  const words = m.settings.account;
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
      toast(words.passwordChanged);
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
          {words.passwordTitle}
        </span>
      }
      description={words.passwordDescription}
    >
      <form onSubmit={submit} className="max-w-md space-y-4">
        <Field
          id="current-password"
          label={words.currentPassword}
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(event) => setCurrent(event.target.value)}
          disabled={busy}
          required
        />
        <Field
          id="new-password"
          label={words.newPassword}
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(event) => setNext(event.target.value)}
          error={tooShort ? m.common.minPasswordLength(MIN_PASSWORD_LENGTH) : null}
          disabled={busy}
          required
        />
        <Field
          id="new-password-again"
          label={words.newPasswordAgain}
          type="password"
          autoComplete="new-password"
          value={again}
          onChange={(event) => setAgain(event.target.value)}
          error={mismatch ? words.passwordsDiffer : null}
          disabled={busy}
          required
        />
        <FormError>{error}</FormError>
        <Button type="submit" disabled={busy || !current || next.length < MIN_PASSWORD_LENGTH || again !== next}>
          {busy ? words.changing : words.changePassword}
        </Button>
      </form>
    </Panel>
  );
}

function DeleteAccount() {
  const router = useRouter();
  const words = useMessages().settings.account;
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
          {words.deleteTitle}
        </span>
      }
      description={words.deleteDescription}
    >
      <div className="flex flex-col gap-4 rounded-block border border-danger/40 bg-danger/[0.06] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-prose text-sm text-pretty text-muted">{words.deleteText}</p>
        <Button variant="danger" className="shrink-0" onClick={() => setOpen(true)}>
          {words.deleteButton}
        </Button>
      </div>
      <Dialog
        open={open}
        onClose={close}
        title={words.deleteDialogTitle}
        description={words.deleteDialogText}
        footer={
          <>
            <Button variant="secondary" onClick={close} disabled={busy}>
              {words.keepAccount}
            </Button>
            <Button type="submit" form={formId} variant="danger" disabled={!password || busy}>
              {busy ? words.deleting : words.deletePermanently}
            </Button>
          </>
        }
      >
        <form id={formId} onSubmit={submit} className="space-y-4">
          <Field
            id="delete-account-password"
            label={words.confirmPassword}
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
