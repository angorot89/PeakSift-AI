"use client";

import { Clapperboard, ImageIcon, Palette, Plus, RotateCcw, Shapes, Star } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/app/page-header";
import { useMessages } from "@/components/i18n/i18n-provider";
import { BrandPreview, type PreviewEdit } from "@/components/app/brand/brand-preview";
import { ColorField } from "@/components/app/brand/color-field";
import { LogoPicker } from "@/components/app/brand/logo-picker";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { InlineAlert } from "@/components/ui/inline-alert";
import { SectionHeader } from "@/components/ui/section-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { StatusPill } from "@/components/ui/status-pill";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/api";
import {
  createBrand,
  deleteBrand,
  getBrandLayout,
  listBrands,
  listTemplates,
  logoUrl,
  updateBrand,
  type Brand,
  type BrandInput,
  type BrandLayout,
  type BrandLogo,
} from "@/lib/brand";
import { emphasisReadable, LOGO_CORNERS, LOGO_SIZES, textOn, type LogoCorner, type LogoSize } from "@/lib/brand-rules";
import { getCaptionStyles, type CaptionStyles } from "@/lib/captions";

type Draft = {
  name: string;
  primary: string;
  accent: string | null;
  emphasis: string | null;
  logo: BrandLogo | null;
  corner: LogoCorner;
  size: LogoSize;
  endText: string;
  isDefault: boolean;
};

const NEW_DRAFT: Draft = {
  name: "",
  primary: "#F43F5E",
  accent: null,
  emphasis: null,
  logo: null,
  corner: "top_right",
  size: "small",
  endText: "",
  isDefault: true,
};

// What Brand Studio previews with: the brand on a typical Short (the template decides the rest).
const SAMPLE_EDIT: PreviewEdit = {
  captions: true,
  preset: "punch",
  captionPosition: "bottom",
  hook: true,
  hookStyle: "boxed",
  hookPosition: "top",
  hookSeconds: 2,
  logo: true,
  endCard: true,
  endCardSeconds: 2,
};

const fromBrand = (brand: Brand): Draft => ({
  name: brand.name,
  primary: brand.primary_color,
  accent: brand.accent_color,
  emphasis: brand.caption_emphasis_color,
  logo: brand.logo,
  corner: brand.logo_position,
  size: brand.logo_size,
  endText: brand.end_card_text ?? "",
  isDefault: brand.is_default,
});

const toInput = (draft: Draft): BrandInput => ({
  name: draft.name.trim(),
  primary_color: draft.primary,
  accent_color: draft.accent,
  caption_emphasis_color: draft.emphasis,
  logo_asset_id: draft.logo?.id ?? null,
  logo_position: draft.corner,
  logo_size: draft.size,
  end_card_text: draft.endText.trim() || null,
});

const same = (a: Draft, b: Draft) => JSON.stringify(toInput(a)) === JSON.stringify(toInput(b)) && a.isDefault === b.isDefault;

/** The three words creators need, explained once at the top. */
function Glossary() {
  const words = useMessages().brand.studio;
  const items: { icon: typeof Palette; title: string; text: string }[] = [
    { icon: Palette, title: words.glossary.brandTitle, text: words.glossary.brandText },
    { icon: Shapes, title: words.glossary.templateTitle, text: words.glossary.templateText },
    { icon: Clapperboard, title: words.glossary.shortTitle, text: words.glossary.shortText },
  ];
  return (
    <ul className="mb-8 grid gap-3 sm:grid-cols-3" aria-label={words.howItWorks}>
      {items.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex gap-3 rounded-block border border-border bg-surface/60 p-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-surface-3 text-foreground">
            <Icon aria-hidden="true" className="size-[18px]" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium text-foreground">{title}</span>
            <span className="block text-small text-muted">{text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Row({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-foreground">{label}</p>
      {children}
      {hint ? <p className="text-caption text-subtle">{hint}</p> : null}
    </div>
  );
}

/** One brand in the library: its colour and logo, its name, whether it is the default, and how
 * many templates use it. Pressing it opens it in the editor below. */
function BrandCard({ brand, templates, selected, onPick }: { brand: Brand; templates: number | null; selected: boolean; onPick: () => void }) {
  const words = useMessages().brand.studio;
  return (
    <li className="min-w-0">
      <button
        type="button"
        aria-pressed={selected}
        onClick={onPick}
        className={`flex min-h-16 w-full items-center gap-3 rounded-block border p-3 text-start transition-[border-color,background-color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
          selected ? "border-accent/55 bg-accent/[0.08]" : "border-border bg-surface-2/50 hover:border-border-strong hover:bg-surface-2"
        }`}
      >
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-block ring-1 ring-white/15"
          style={{ background: brand.primary_color }}
        >
          {brand.logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- a private, session-authenticated image
            <img src={logoUrl(brand.logo)} alt="" className="size-9 object-contain" />
          ) : (
            <span className="text-lg font-bold" style={{ color: textOn(brand.primary_color) }}>
              {brand.name.charAt(0).toUpperCase()}
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-foreground">{brand.name}</span>
            {brand.is_default ? <StatusPill tone="accent">{words.isDefault}</StatusPill> : null}
          </span>
          {templates !== null ? (
            <span className="mt-0.5 block text-caption text-subtle">
              {words.templateCount(templates)}
            </span>
          ) : null}
        </span>
      </button>
    </li>
  );
}

export function BrandStudioView({ templates }: { templates?: ReactNode }) {
  const m = useMessages();
  const words = m.brand.studio;
  const toast = useToast();
  const [brands, setBrands] = useState<Brand[] | null>(null);
  const [spec, setSpec] = useState<CaptionStyles | null>(null);
  const [layout, setLayout] = useState<BrandLayout | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(NEW_DRAFT);
  const [saved, setSaved] = useState<Draft>(NEW_DRAFT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picker, setPicker] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [usage, setUsage] = useState<Record<string, number> | null>(null);

  const pick = useCallback((brand: Brand | null) => {
    const next = brand ? fromBrand(brand) : { ...NEW_DRAFT };
    setSelected(brand ? brand.id : "new");
    setDraft(next);
    setSaved(next);
    setError(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listBrands(), getCaptionStyles(), getBrandLayout()])
      .then(([list, styles, numbers]) => {
        if (cancelled) return;
        setBrands(list);
        setSpec(styles);
        setLayout(numbers);
        if (list.length) pick(list[0]);
      })
      .catch((failure: unknown) => !cancelled && setLoadError(errorMessage(failure)));
    // How many templates use each brand (the library shows it; nothing depends on it).
    listTemplates()
      .then((list) => {
        if (cancelled) return;
        const counts: Record<string, number> = {};
        for (const template of list) {
          if (template.brand) counts[template.brand.id] = (counts[template.brand.id] ?? 0) + 1;
        }
        setUsage(counts);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [pick]);

  const dirty = selected !== null && !same(draft, saved);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const preview = useMemo(
    () => ({
      name: draft.name.trim() || m.brand.preview.yourBrand,
      primary: draft.primary,
      accent: draft.accent,
      emphasis: draft.emphasis,
      logoUrl: draft.logo ? logoUrl(draft.logo) : null,
      corner: draft.corner,
      size: draft.size,
      endText: draft.endText.trim() || null,
    }),
    [draft, m],
  );

  async function save() {
    if (!draft.name.trim()) {
      setError(words.nameRequired);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const input = toInput(draft);
      const result =
        selected === "new"
          ? await createBrand({ ...input, is_default: draft.isDefault })
          : await updateBrand(selected!, { ...input, is_default: draft.isDefault });
      const list = await listBrands();
      setBrands(list);
      pick(list.find((b) => b.id === result.id) ?? result);
      toast(words.brandSaved);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!selected || selected === "new") return;
    try {
      await deleteBrand(selected);
      const list = await listBrands();
      setBrands(list);
      setConfirmDelete(false);
      if (list.length) pick(list[0]);
      else {
        setSelected(null);
      }
      toast(words.brandDeleted);
    } catch (failure) {
      setConfirmDelete(false);
      setError(errorMessage(failure));
    }
  }

  const emphasisStatus = draft.emphasis
    ? emphasisReadable(draft.emphasis)
      ? { tone: "ok" as const, text: words.emphasisReadable }
      : { tone: "warn" as const, text: words.emphasisTooDark }
    : null;

  return (
    <div>
      <PageHeader
        size="hero"
        title={words.title}
        description={words.description}
      />
      <Glossary />
      {loadError ? <InlineAlert title={words.loadError}>{loadError}</InlineAlert> : null}

      <section aria-labelledby="brand-heading" className="mb-12">
        {brands === null && !loadError ? <Skeleton className="h-96 rounded-card" /> : null}
        {brands !== null && brands.length === 0 && selected === null ? (
          <>
            <SectionHeader id="brand-heading" title={words.yourBrand} description={words.yourBrandText} />
            <EmptyState
              icon={Palette}
              title={words.emptyTitle}
              description={words.emptyText}
              action={<Button onClick={() => pick(null)}>{words.createYourBrand}</Button>}
            />
          </>
        ) : null}

        {brands !== null && (brands.length > 0 || selected !== null) ? (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="min-w-0 space-y-6">
              {brands.length > 0 ? (
                <Card>
                  <SectionHeader
                    id="brand-heading"
                    title={words.libraryTitle}
                    description={words.libraryText}
                    actions={
                      <Button variant="secondary" size="sm" onClick={() => pick(null)} disabled={selected === "new"}>
                        <Plus aria-hidden="true" className="size-4" /> {words.newBrand}
                      </Button>
                    }
                  />
                  <ul aria-label={words.brands} className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                    {brands.map((brand) => (
                      <BrandCard
                        key={brand.id}
                        brand={brand}
                        templates={usage ? (usage[brand.id] ?? 0) : null}
                        selected={selected === brand.id}
                        onPick={() => pick(brand)}
                      />
                    ))}
                  </ul>
                </Card>
              ) : (
                <h2 id="brand-heading" className="sr-only">
                  {words.yourBrand}
                </h2>
              )}
              {selected !== null && spec && layout ? (
                <Card>
            <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-section">{selected === "new" ? words.newBrand : words.editBrand}</h3>
                <p className="mt-1 text-sm text-muted">{words.editorText}</p>
              </div>
              <div className="flex items-center gap-2">
                {dirty ? <StatusPill tone="warning">{words.unsaved}</StatusPill> : null}
                {dirty && selected !== "new" ? (
                  <Button type="button" variant="secondary" size="sm" onClick={() => setDraft(saved)}>
                    <RotateCcw aria-hidden="true" /> {words.reset}
                  </Button>
                ) : null}
              </div>
            </div>
            <form
              className="min-w-0 space-y-6"
              onSubmit={(event) => {
                event.preventDefault();
                void save();
              }}
              aria-label={selected === "new" ? words.newBrand : words.brandForm(saved.name)}
            >
              <Field
                id="brand-name"
                label={words.brandName}
                value={draft.name}
                maxLength={60}
                placeholder={words.brandNamePlaceholder}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              />
              <div className="grid gap-6 sm:grid-cols-2">
                <ColorField label={words.primary} hint={words.primaryHint} value={draft.primary} onChange={(v) => v && setDraft({ ...draft, primary: v })} />
                <ColorField label={words.accent} hint={words.accentHint} optional value={draft.accent} fallback={draft.primary} onChange={(v) => setDraft({ ...draft, accent: v })} />
              </div>
              <ColorField
                label={words.emphasis}
                hint={words.emphasisHint}
                optional
                value={draft.emphasis}
                onChange={(v) => setDraft({ ...draft, emphasis: v })}
                status={emphasisStatus}
              />
              <Row label={words.logo} hint={words.logoHint}>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="checkerboard flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-block border border-border">
                    {draft.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element -- a private, session-authenticated image
                      <img src={logoUrl(draft.logo)} alt="" className="size-11 object-contain" />
                    ) : (
                      <ImageIcon aria-hidden="true" className="size-5 text-subtle" />
                    )}
                  </span>
                  <span className="min-w-0 truncate text-sm text-muted">{draft.logo ? draft.logo.name : words.noLogo}</span>
                  <Button type="button" variant="secondary" size="sm" onClick={() => setPicker(true)}>
                    {draft.logo ? words.changeLogo : words.chooseLogo}
                  </Button>
                  {draft.logo ? (
                    <Button type="button" variant="ghost" size="sm" onClick={() => setDraft({ ...draft, logo: null })}>
                      {words.remove}
                    </Button>
                  ) : null}
                </div>
              </Row>
              {draft.logo ? (
                <div className="grid gap-6 sm:grid-cols-2">
                  <Row label={words.corner}>
                    <SegmentedControl
                      label={words.logoCorner}
                      size="sm"
                      options={LOGO_CORNERS.map((c) => ({ value: c, label: m.brand.corners[c] }))}
                      value={draft.corner}
                      onChange={(corner) => setDraft({ ...draft, corner })}
                    />
                  </Row>
                  <Row label={words.size}>
                    <SegmentedControl
                      label={words.logoSize}
                      size="sm"
                      options={LOGO_SIZES.map((s) => ({ value: s, label: m.brand.sizes[s] }))}
                      value={draft.size}
                      onChange={(size) => setDraft({ ...draft, size })}
                    />
                  </Row>
                </div>
              ) : null}
              <Field
                id="brand-end-text"
                label={words.endLine}
                value={draft.endText}
                maxLength={40}
                placeholder={words.endLinePlaceholder}
                onChange={(event) => setDraft({ ...draft, endText: event.target.value })}
              />
              <label className="flex min-h-11 items-center gap-3 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={draft.isDefault}
                  onChange={(event) => setDraft({ ...draft, isDefault: event.target.checked })}
                  className="size-5 accent-[var(--color-accent)]"
                />
                <span className="inline-flex items-center gap-1.5">
                  <Star aria-hidden="true" className="size-4 text-accent-soft" /> {words.useAsDefault}
                </span>
              </label>
              {error ? <InlineAlert title={m.common.thatDidNotWork}>{error}</InlineAlert> : null}
              <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
                <Button type="submit" disabled={saving || (!dirty && selected !== "new")}>
                  {saving ? m.common.saving : selected === "new" ? words.createBrand : words.saveBrand}
                </Button>
                <p className="text-caption text-subtle" role="status">
                  {dirty ? words.unsaved : selected === "new" ? "" : m.common.saved}
                </p>
                {selected !== "new" ? (
                  <Button type="button" variant="ghost" size="sm" className="ms-auto text-rose-300" onClick={() => setConfirmDelete(true)}>
                    {words.deleteBrand}
                  </Button>
                ) : brands && brands.length > 0 ? (
                  <Button type="button" variant="ghost" size="sm" className="ms-auto" onClick={() => pick(brands[0])}>
                    {m.common.cancel}
                  </Button>
                ) : null}
              </div>
            </form>
                </Card>
              ) : null}
            </div>
            {selected !== null && spec && layout ? (
              <aside aria-labelledby="preview-heading" className="xl:sticky xl:top-6 xl:self-start">
                <Card>
                  <h2 id="preview-heading" className="text-section">
                    {words.livePreview}
                  </h2>
                  <p className="mt-1 mb-4 text-sm text-muted">{words.livePreviewText}</p>
                  <BrandPreview spec={spec} layout={layout} brand={preview} edit={SAMPLE_EDIT} />
                </Card>
              </aside>
            ) : null}
          </div>
        ) : null}
      </section>

      {templates}

      <LogoPicker
        open={picker}
        onClose={() => setPicker(false)}
        selected={draft.logo?.id ?? null}
        onSelect={(logo) => setDraft({ ...draft, logo })}
      />
      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={m.brand.library.deleteTitle(saved.name)}
        description={words.deleteText}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              {m.brand.library.keepIt}
            </Button>
            <Button variant="danger" onClick={() => void remove()}>
              {words.deleteBrand}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">{m.brand.library.cannotUndo}</p>
      </Dialog>
    </div>
  );
}
