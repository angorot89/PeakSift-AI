"use client";

import { Copy, MoreHorizontal, Pencil, Plus, Shapes, Star, Trash2, Type } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { cardClasses } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { InlineAlert } from "@/components/ui/inline-alert";
import { Menu } from "@/components/ui/menu";
import { SectionHeader } from "@/components/ui/section-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { deleteTemplate, duplicateTemplate, listTemplates, updateTemplate, type Template } from "@/lib/brand";
import { summary } from "@/lib/template-rules";

/** The creator's Short templates: the default first, then the most recently changed. */
export function TemplateLibrary() {
  const m = useMessages();
  const words = m.brand.library;
  const toast = useToast();
  const router = useRouter();
  const [items, setItems] = useState<Template[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<Template | null>(null);
  const [newName, setNewName] = useState("");
  const [deleting, setDeleting] = useState<Template | null>(null);

  const load = useCallback(() => {
    listTemplates()
      .then(setItems)
      .catch((failure: unknown) => setError(errorMessage(failure)));
  }, []);
  useEffect(load, [load]);

  async function act(task: () => Promise<unknown>, done: string) {
    setError(null);
    try {
      await task();
      toast(done);
      load();
    } catch (failure) {
      setError(errorMessage(failure));
    }
  }

  return (
    <section aria-labelledby="templates-heading">
      <SectionHeader
        id="templates-heading"
        title={words.title}
        description={words.description}
        actions={
          items && items.length > 0 ? (
            <ButtonLink href="/brand/templates/new" variant="secondary" size="sm">
              <Plus aria-hidden="true" className="size-4" /> {words.newTemplate}
            </ButtonLink>
          ) : null
        }
      />
      {error ? <InlineAlert title={m.common.thatDidNotWork}>{error}</InlineAlert> : null}
      {items === null && !error ? <Skeleton className="h-40 rounded-card" /> : null}
      {items !== null && items.length === 0 ? (
        <EmptyState
          icon={Shapes}
          title={words.emptyTitle}
          description={words.emptyText}
          action={<ButtonLink href="/brand/templates/new">{words.createOne}</ButtonLink>}
        />
      ) : null}
      {items && items.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((t) => (
            <li key={t.id} className={`${cardClasses({ padding: "md" })} flex min-w-0 flex-col gap-3`}>
              <div className="flex items-start gap-3">
                <span aria-hidden="true" className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-control" style={{ backgroundColor: t.brand?.primary_color ?? "#27272A" }}>
                  <Type className="size-4 text-white/90" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-title text-foreground">
                    <Link href={`/brand/templates/${t.id}`} className="rounded hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center">
                      {t.name}
                    </Link>
                  </h3>
                  <p className="text-caption text-muted">
                    {t.brand ? t.brand.name : words.noBrand}
                    {t.recipe ? words.recipeStyle(m.brand.recipes[t.recipe]) : ""}
                    {words.updated(formatDate(t.updated_at))}
                  </p>
                </div>
                <Menu
                  label={words.actionsFor(t.name)}
                  trigger={<MoreHorizontal aria-hidden="true" className="size-4" />}
                  items={[
                    { label: words.edit, icon: Pencil, onSelect: () => router.push(`/brand/templates/${t.id}`) },
                    ...(t.is_default ? [] : [{ label: words.useForNew, icon: Star, onSelect: () => void act(() => updateTemplate(t.id, { is_default: true }), words.newShortsStartFrom(t.name)) }]),
                    { label: words.duplicate, icon: Copy, onSelect: () => void act(() => duplicateTemplate(t.id), words.duplicated) },
                    { label: words.rename, icon: Type, onSelect: () => { setRenaming(t); setNewName(t.name); } },
                    { label: words.delete, icon: Trash2, tone: "danger", onSelect: () => setDeleting(t) },
                  ]}
                />
              </div>
              {t.is_default ? (
                <p className="inline-flex w-fit items-center gap-1 rounded-full bg-accent/[0.12] px-2 py-0.5 text-caption font-medium text-accent-soft">
                  <Star aria-hidden="true" className="size-3" /> {words.isDefault}
                </p>
              ) : null}
              <p className="text-small text-muted">{summary(t.config, Boolean(t.brand?.has_logo), m.brand)}</p>
              {t.description ? <p className="line-clamp-2 text-small text-subtle">{t.description}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}

      <Dialog
        open={renaming !== null}
        onClose={() => setRenaming(null)}
        title={words.renameTitle}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRenaming(null)}>
              {m.common.cancel}
            </Button>
            <Button
              disabled={!newName.trim()}
              onClick={() => {
                const target = renaming!;
                setRenaming(null);
                void act(() => updateTemplate(target.id, { name: newName.trim() }), words.renamed);
              }}
            >
              {words.rename}
            </Button>
          </>
        }
      >
        <Field id="rename-template" label={words.name} value={newName} maxLength={60} data-autofocus onChange={(e) => setNewName(e.target.value)} />
      </Dialog>
      <Dialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={words.deleteTitle(deleting?.name ?? "")}
        description={words.deleteText}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>
              {words.keepIt}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const target = deleting!;
                setDeleting(null);
                void act(() => deleteTemplate(target.id), words.deleted);
              }}
            >
              {words.deleteTemplate}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">{words.cannotUndo}</p>
      </Dialog>
    </section>
  );
}
