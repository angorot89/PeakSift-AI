"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/api";
import { deleteProject, type Project } from "@/lib/projects";

/** Permanent deletion of a project and every file in it, confirmed by typing its name. */
export function DeleteProjectDialog({ project, open, onClose }: { project: Project; open: boolean; onClose: () => void }) {
  const m = useMessages();
  const words = m.home.deleteProject;
  const router = useRouter();
  const toast = useToast();
  const formId = useId();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const matches = typed === project.name;

  function close() {
    if (busy) return;
    setTyped("");
    setError(null);
    onClose();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!matches || busy) return;
    setBusy(true);
    setError(null);
    try {
      await deleteProject(project.id, typed);
      toast(words.deleted(project.name));
      router.replace("/projects");
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={words.title}
      description={words.description}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={busy}>
            {m.common.cancel}
          </Button>
          <Button type="submit" form={formId} variant="danger" disabled={!matches || busy}>
            {busy ? words.deleting : words.deletePermanently}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-4">
        <Field
          id="confirm-project-name"
          label={words.typeToConfirm(project.name)}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          autoComplete="off"
          spellCheck={false}
          data-autofocus
          disabled={busy}
        />
        <FormError>{error}</FormError>
      </form>
    </Dialog>
  );
}
