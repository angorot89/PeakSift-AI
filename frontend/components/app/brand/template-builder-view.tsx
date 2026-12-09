"use client";

import { Switch as ToggleSwitch } from "@/components/ui/switch";
import { Captions, Clapperboard, Images, Music2, Palette, Sparkles, Star, Type } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/app/page-header";
import { useMessages } from "@/components/i18n/i18n-provider";
import { BrandPreview } from "@/components/app/brand/brand-preview";
import { PresetSample } from "@/components/app/editor/caption-layer";
import { ControlGroup, InlineCheck, OptionCard } from "@/components/app/editor/controls";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { InlineAlert } from "@/components/ui/inline-alert";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { ToolTabs, type TabItem } from "@/components/ui/tool-tabs";
import { errorMessage } from "@/lib/api";
import {
  createTemplate,
  getBrandLayout,
  getTemplate,
  listBrands,
  listTemplateStarters,
  logoUrl,
  updateTemplate,
  type Brand,
  type BrandLayout,
  type Template,
  type TemplateRecipe,
  type TemplateSettings,
  type TemplateStarter,
} from "@/lib/brand";
import { getCaptionStyles, type CaptionStyles } from "@/lib/captions";
import { currentFormatLocale } from "@/lib/format";
import { BLANK, freeHookPositions, resolved, sameSettings, startFrom, TEMPLATE_RECIPES } from "@/lib/template-rules";

type Tool = "style" | "captions" | "opening" | "visuals" | "sound" | "brand";

type Meta = { name: string; description: string; recipe: TemplateRecipe | null; brandId: string | null; isDefault: boolean };

const FRAMING: TemplateSettings["framing"][] = ["auto", "smart_reframe", "blur_background", "center_crop", "fit"];

function Switch({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 rounded-block border border-border bg-surface-2 px-3.5 py-3">
      <div className="min-w-0">
        <p id={`${id}-label`} className="text-sm font-medium text-foreground">
          {label}
        </p>
        {hint ? (
          <p id={`${id}-hint`} className="text-xs text-subtle">
            {hint}
          </p>
        ) : null}
      </div>
      <ToggleSwitch checked={checked} onChange={onChange} labelledBy={`${id}-label`} describedBy={hint ? `${id}-hint` : undefined} />
    </div>
  );
}

function Advanced({ children }: { children: ReactNode }) {
  const words = useMessages().brand.builder;
  return (
    <details className="group rounded-block border border-border bg-surface/60">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-3.5 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        {words.advanced}
        <span aria-hidden="true" className="text-subtle transition-transform group-open:rotate-90 motion-reduce:transition-none">
          ›
        </span>
      </summary>
      <div className="space-y-5 border-t border-border p-3.5">{children}</div>
    </details>
  );
}

function Choice<T extends string>({ legend, hint, value, options, onChange }: { legend: string; hint?: string; value: T; options: { value: T; label: string; disabled?: boolean }[]; onChange: (v: T) => void }) {
  return (
    <ControlGroup legend={legend} hint={hint}>
      <SegmentedControl label={legend} options={options} value={value} onChange={onChange} />
    </ControlGroup>
  );
}

const STYLE = "style";

export function TemplateBuilderView({ templateId, start }: { templateId?: string; start?: string | null }) {
  const m = useMessages();
  const words = m.brand.builder;
  const router = useRouter();
  const toast = useToast();
  const [spec, setSpec] = useState<CaptionStyles | null>(null);
  const [layout, setLayout] = useState<BrandLayout | null>(null);
  const [brands, setBrands] = useState<Brand[] | null>(null);
  const [starters, setStarters] = useState<TemplateStarter[] | null>(null);
  const [existing, setExisting] = useState<Template | null>(null);
  const [settings, setSettings] = useState<TemplateSettings>(BLANK);
  const [savedSettings, setSavedSettings] = useState<TemplateSettings>(BLANK);
  const [meta, setMeta] = useState<Meta>({ name: "", description: "", recipe: null, brandId: null, isDefault: false });
  const [savedMeta, setSavedMeta] = useState<Meta | null>(null);
  const [tool, setTool] = useState<Tool>(STYLE);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [picked, setPicked] = useState(Boolean(templateId) || Boolean(start));
  const [market, setMarket] = useState("global");

  useEffect(() => {
    let cancelled = false;
    Promise.all([getCaptionStyles(), getBrandLayout(), listBrands(), listTemplateStarters(start?.startsWith("ma_") ? "ma" : undefined), templateId ? getTemplate(templateId) : Promise.resolve(null)])
      .then(([styles, numbers, brandList, starterList, template]) => {
        if (cancelled) return;
        setSpec(styles);
        setLayout(numbers);
        setBrands(brandList);
        setStarters(starterList);
        const defaultBrand = brandList.find((b) => b.is_default)?.id ?? null;
        if (template) {
          setExisting(template);
          const loaded = { ...BLANK, ...template.config };
          const m = { name: template.name, description: template.description, recipe: template.recipe, brandId: template.brand?.id ?? null, isDefault: template.is_default };
          setSettings(loaded);
          setSavedSettings(loaded);
          setMeta(m);
          setSavedMeta(m);
        } else {
          const starter = starterList.find((s) => s.key === start) ?? starterList.find((s) => s.recipe === start) ?? null;
          setSettings(startFrom(starter));
          // A curated market format starts named after itself (the creator can rename it).
          const curated = starter && starter.market !== "global";
          setMeta((m) => ({
            ...m,
            recipe: starter?.recipe ?? null,
            brandId: defaultBrand,
            ...(curated ? { name: starter.label, description: starter.description } : {}),
          }));
          setMarket(starter?.market ?? "global");
        }
      })
      .catch((failure: unknown) => !cancelled && setLoadError(errorMessage(failure)));
    return () => {
      cancelled = true;
    };
  }, [templateId, start]);

  const starter = starters?.find((s) => s.recipe === meta.recipe && s.market === "global")?.config ?? null;
  const view = resolved(settings, starter);
  const brand = brands?.find((b) => b.id === meta.brandId) ?? null;
  const dirty = savedMeta === null || !sameSettings(settings, savedSettings) || JSON.stringify(meta) !== JSON.stringify(savedMeta);

  useEffect(() => {
    if (!dirty || !picked) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, picked]);

  const previewBrand = useMemo(
    () => ({
      name: brand?.name ?? m.brand.preview.yourBrand,
      primary: brand?.primary_color ?? "#3F3F46",
      accent: brand?.accent_color ?? null,
      emphasis: brand?.caption_emphasis_color ?? null,
      logoUrl: brand?.logo ? logoUrl(brand.logo) : null,
      corner: brand?.logo_position ?? "top_right",
      size: brand?.logo_size ?? "small",
      endText: brand?.end_card_text ?? null,
    }),
    [brand, m],
  );

  const set = (changes: Partial<TemplateSettings>) => setSettings((s) => ({ ...s, ...changes }));

  async function save() {
    if (!meta.name.trim()) {
      setNameError(words.nameRequired);
      document.getElementById("template-name")?.focus();
      return;
    }
    setNameError(null);
    setSaving(true);
    setError(null);
    const input = {
      name: meta.name.trim(),
      description: meta.description.trim(),
      recipe: meta.recipe,
      brand_profile_id: meta.brandId,
      config: settings,
      is_default: meta.isDefault,
      ...(existing ? {} : { market }),
    };
    try {
      const result = existing ? await updateTemplate(existing.id, input) : await createTemplate(input);
      const loaded = { ...BLANK, ...result.config };
      const m = { name: result.name, description: result.description, recipe: result.recipe, brandId: result.brand?.id ?? null, isDefault: result.is_default };
      setExisting(result);
      setSettings(loaded);
      setSavedSettings(loaded);
      setMeta(m);
      setSavedMeta(m);
      toast(words.templateSaved);
      if (!templateId) router.replace(`/brand/templates/${result.id}`);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  if (loadError) return <InlineAlert title={words.loadError}>{loadError}</InlineAlert>;
  if (!spec || !layout || !starters || !brands) return <Skeleton className="h-[40rem] rounded-card" />;

  if (!picked) {
    return (
      <div>
        <PageHeader title={words.newTemplate} description={words.pickText} back={{ href: "/brand", label: m.brand.studio.title }} />
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label={words.startingPoints}>
          {[...starters.map((s) => ({ key: s.recipe as string, label: s.label, text: s.description })), { key: "blank", label: words.blank, text: words.blankText }].map((item) => (
            <li key={item.key}>
              <button
                type="button"
                onClick={() => {
                  const chosen = starters.find((s) => s.recipe === item.key) ?? null;
                  setSettings(startFrom(chosen));
                  setMeta((m) => ({ ...m, recipe: chosen?.recipe ?? null }));
                  setPicked(true);
                }}
                className="flex h-full min-h-24 w-full flex-col items-start gap-1 rounded-card border border-border bg-surface p-4 text-start transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span className="text-title text-foreground">{item.label}</span>
                <span className="text-sm text-muted">{item.text}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const tabs: TabItem<Tool>[] = [
    { key: "style", label: words.tabs.style, icon: Clapperboard },
    { key: "captions", label: words.tabs.captions, icon: Captions, mark: settings.captions ? "on" : null },
    { key: "opening", label: words.tabs.opening, icon: Type, mark: settings.hook ? "on" : null },
    { key: "visuals", label: words.tabs.visuals, icon: Images, mark: settings.broll !== "none" ? "on" : null },
    { key: "sound", label: words.tabs.sound, icon: Music2 },
    { key: "brand", label: words.tabs.brand, icon: Palette, mark: brand ? "on" : null },
  ];

  return (
    <div>
      <PageHeader
        title={existing ? existing.name : words.newTemplate}
        description={words.description}
        back={{ href: "/brand", label: m.brand.studio.title }}
      />
      <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-6 lg:self-start">
          <BrandPreview spec={spec} layout={layout} brand={previewBrand} edit={{ ...view, preset: view.preset, captionPosition: view.captionPosition, hookStyle: view.hookStyle, hookPosition: view.hookPosition }} />
        </div>
        <Card className="min-w-0 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="template-name" label={words.templateName} value={meta.name} maxLength={60} placeholder={words.templateNamePlaceholder} error={nameError} onChange={(e) => setMeta({ ...meta, name: e.target.value })} />
            <Field id="template-description" label={words.templateDescription} value={meta.description} maxLength={200} placeholder={words.descriptionPlaceholder} onChange={(e) => setMeta({ ...meta, description: e.target.value })} />
          </div>
          <ToolTabs items={tabs} value={tool} onChange={setTool} label={words.settings} idBase="template" />
          <div role="tabpanel" id={`template-panel-${tool}`} aria-labelledby={`template-tab-${tool}`} className="space-y-5">
            {tool === "style" ? (
              <>
                <Choice
                  legend={words.startingStyle}
                  hint={words.startingStyleHint}
                  value={meta.recipe ?? "none"}
                  options={[...TEMPLATE_RECIPES.map((r) => ({ value: r as string, label: m.brand.recipes[r] })), { value: "none", label: words.none }]}
                  onChange={(r) => setMeta({ ...meta, recipe: r === "none" ? null : (r as TemplateRecipe) })}
                />
                <ControlGroup legend={words.framingLegend}>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {FRAMING.map((value) => ({ value, ...words.framing[value] })).map((f) => (
                      <OptionCard key={f.value} name="template-framing" value={f.value} label={words.framingOption(f.label, f.hint)} checked={settings.framing === f.value} onChange={() => set({ framing: f.value })} badge={false} className="px-3 py-2.5">
                        <span className="flex items-center justify-between gap-1.5 text-small font-medium text-foreground">
                          {f.label}
                          <InlineCheck on={settings.framing === f.value} />
                        </span>
                        <span className="block text-caption leading-snug text-subtle">{f.hint}</span>
                      </OptionCard>
                    ))}
                  </div>
                </ControlGroup>
                {settings.framing === "smart_reframe" ? (
                  <p className="text-caption text-subtle">{words.smartReframeNote}</p>
                ) : null}
              </>
            ) : null}

            {tool === "captions" ? (
              <>
                <Switch label={words.captions} hint={words.captionsHint} checked={settings.captions} onChange={(captions) => set({ captions })} />
                {settings.captions ? (
                  <>
                    <ControlGroup legend={words.captionStyle} hint={settings.caption_preset ? undefined : words.usingStyleChoice}>
                      <div className="grid grid-cols-2 gap-2">
                        {spec.presets.map((preset) => (
                          <OptionCard key={preset.name} name="template-preset" value={preset.name} label={preset.label} checked={view.preset === preset.name} onChange={() => set({ caption_preset: preset.name })} badge={false} className="overflow-hidden">
                            <span aria-hidden="true" className="flex h-[60px] items-center justify-center bg-[linear-gradient(135deg,#3f3f46,#1f1f23)] px-2">
                              <PresetSample spec={spec} preset={preset.name} />
                            </span>
                            <span className="flex items-center justify-between gap-1.5 px-2.5 py-2 text-small font-medium text-foreground">
                              {preset.label}
                              <InlineCheck on={view.preset === preset.name} />
                            </span>
                          </OptionCard>
                        ))}
                      </div>
                    </ControlGroup>
                    <Choice
                      legend={words.captionPosition}
                      value={view.captionPosition}
                      options={(["top", "center", "bottom"] as const).map((p) => ({ value: p, label: m.brand.positions[p] }))}
                      onChange={(caption_position) => {
                        const hookPosition = settings.hook_position === caption_position ? freeHookPositions(caption_position)[0] : settings.hook_position;
                        set({ caption_position, hook_position: hookPosition });
                      }}
                    />
                  </>
                ) : null}
              </>
            ) : null}

            {tool === "opening" ? (
              <>
                <Switch label={words.openingHook} hint={words.openingHookHint} checked={settings.hook} onChange={(hook) => set({ hook })} />
                {settings.hook ? (
                  <>
                    <Choice
                      legend={words.hookStyle}
                      value={view.hookStyle}
                      options={spec.hook.styles.map((s) => ({ value: s.name, label: s.label }))}
                      onChange={(hook_style) => set({ hook_style })}
                    />
                    <Choice
                      legend={words.hookPosition}
                      hint={settings.captions ? words.hookPositionHint : undefined}
                      value={view.hookPosition}
                      options={(["top", "center"] as const).map((p) => ({ value: p, label: m.brand.positions[p], disabled: settings.captions && view.captionPosition === p }))}
                      onChange={(hook_position) => set({ hook_position })}
                    />
                    <Advanced>
                      <ControlGroup legend={words.secondsOnScreen} hint={words.seconds(view.hookSeconds.toLocaleString(currentFormatLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }))}>
                        <input
                          type="range"
                          min={spec.hook.min_seconds}
                          max={spec.hook.max_seconds}
                          step={0.5}
                          value={view.hookSeconds}
                          aria-label={words.hookSecondsLabel}
                          onChange={(e) => set({ hook_seconds: Number(e.target.value) })}
                          className="w-full accent-[var(--color-accent)]"
                        />
                      </ControlGroup>
                    </Advanced>
                    <p className="text-caption text-subtle">{words.wordsFromClip}</p>
                  </>
                ) : null}
              </>
            ) : null}

            {tool === "visuals" ? (
              <Choice
                legend={words.broll}
                hint={words.brollHint}
                value={settings.broll}
                options={[{ value: "none" as const, label: words.none }, { value: "light" as const, label: words.brollLight }, { value: "recipe" as const, label: words.brollRecipe }]}
                onChange={(broll) => set({ broll })}
              />
            ) : null}

            {tool === "sound" ? (
              <>
                <p className="rounded-block border border-border bg-surface-2 px-3.5 py-3 text-sm text-muted">
                  {words.noMusic}
                </p>
                <Choice
                  legend={words.musicLevel}
                  value={settings.music_level ?? "style"}
                  options={[{ value: "style", label: words.stylesChoice }, ...(["quiet", "low", "medium"] as const).map((level) => ({ value: level, label: words.levels[level] }))]}
                  onChange={(level) => set({ music_level: level === "style" ? null : (level as TemplateSettings["music_level"]) })}
                />
                <Switch label={words.soundEffects} hint={words.soundEffectsHint} checked={settings.sound_effects} onChange={(sound_effects) => set({ sound_effects })} />
                <Advanced>
                  <Choice
                    legend={words.ducking}
                    value={settings.ducking ?? "style"}
                    options={[{ value: "style", label: words.stylesChoice }, ...(["off", "light", "medium", "strong"] as const).map((d) => ({ value: d, label: words.duckings[d] }))]}
                    onChange={(d) => set({ ducking: d === "style" ? null : (d as TemplateSettings["ducking"]) })}
                  />
                  <Switch label={words.evenLoudness} hint={words.evenLoudnessHint} checked={settings.normalize_loudness} onChange={(normalize_loudness) => set({ normalize_loudness })} />
                </Advanced>
              </>
            ) : null}

            {tool === "brand" ? (
              <>
                <Choice
                  legend={words.brandLegend}
                  value={meta.brandId ?? "none"}
                  options={[...brands.map((b) => ({ value: b.id, label: b.name })), { value: "none", label: words.noBrandOption }]}
                  onChange={(id) => setMeta({ ...meta, brandId: id === "none" ? null : id })}
                />
                {brands.length === 0 ? (
                  <p className="text-sm text-muted">
                    {words.noBrandYet}
                    <Link href="/brand" className="text-foreground underline underline-offset-2">
                      {words.createInStudio}
                    </Link>
                    .
                  </p>
                ) : null}
                {brand ? (
                  <>
                    <Switch label={words.showLogo} hint={brand.logo ? words.showLogoHint : words.noLogoYet} checked={settings.logo} onChange={(logo) => set({ logo })} />
                    <Switch label={words.endCard} hint={words.endCardHint} checked={settings.end_card} onChange={(end_card) => set({ end_card, end_card_seconds: end_card ? (settings.end_card_seconds ?? 2) : null })} />
                    {settings.end_card ? (
                      <ControlGroup legend={words.endCardLength} hint={words.endCardEvery(view.endCardSeconds.toLocaleString(currentFormatLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }))}>
                        <input
                          type="range"
                          min={layout.end_card_seconds[0]}
                          max={layout.end_card_seconds[1]}
                          step={0.5}
                          value={view.endCardSeconds}
                          aria-label={words.endCardSecondsLabel}
                          onChange={(e) => set({ end_card_seconds: Number(e.target.value) })}
                          className="w-full accent-[var(--color-accent)]"
                        />
                      </ControlGroup>
                    ) : null}
                  </>
                ) : null}
              </>
            ) : null}
          </div>

          <label className="flex min-h-11 items-center gap-3 text-sm text-foreground">
            <input type="checkbox" checked={meta.isDefault} onChange={(e) => setMeta({ ...meta, isDefault: e.target.checked })} className="size-5 accent-[var(--color-accent)]" />
            <span className="inline-flex items-center gap-1.5">
              <Star aria-hidden="true" className="size-4 text-accent-soft" /> {words.startNewShorts}
            </span>
          </label>
          {error ? <InlineAlert title={m.common.thatDidNotWork}>{error}</InlineAlert> : null}
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
            <Button onClick={() => void save()} disabled={saving || (!dirty && Boolean(existing))}>
              <Sparkles aria-hidden="true" className="size-4" />
              {saving ? m.common.saving : existing ? words.saveTemplate : words.createTemplate}
            </Button>
            <p className="text-caption text-subtle" role="status">
              {dirty ? words.unsaved : m.common.saved}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
