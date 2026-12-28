"use client";

import {
  ArrowRight,
  ChevronDown,
  Globe,
  ImageIcon,
  Languages,
  MessageSquareQuote,
  Music,
  Plus,
  Search,
  Shapes,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState } from "@/components/app/states";
import { useAuth } from "@/components/auth/auth-provider";
import { useMessages } from "@/components/i18n/i18n-provider";
import { ButtonLink } from "@/components/ui/button-link";
import { Menu } from "@/components/ui/menu";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { inputClasses } from "@/components/ui/input-styles";
import { SectionHeader } from "@/components/ui/section-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/ui/status-pill";
import { errorMessage } from "@/lib/api";
import { currentFormatLocale } from "@/lib/format";
import { labelLine, labelsOf } from "@/lib/asset-labels";
import { listTemplates, listTemplateStarters } from "@/lib/brand";
import { getLocalAssets, getMarkets, setDefaultMarket, type KitAsset, type Markets } from "@/lib/markets";
import { defaultMode, defaultModeLabel, KIT_TABS, kitFilters, kitMatches, kitTab, MODES, MOROCCO_SECTIONS, type KitTab, type MoroccoSectionKey } from "@/lib/morocco";
import type { Messages } from "@/lib/i18n/messages";
import { useApi } from "@/lib/use-api";
import { visualThumbnailUrl } from "@/lib/visuals";

const ICONS: Record<MoroccoSectionKey, LucideIcon> = {
  darija_hooks: MessageSquareQuote,
  local_templates: Shapes,
  local_assets: ImageIcon,
  local_sounds: Music,
  ask: Sparkles,
};

const loadVisuals = () => getLocalAssets("ma", "visual");
const loadSounds = () => getLocalAssets("ma", "audio");
const loadFormats = () => listTemplateStarters("ma");

/** Global or Morocco Mode: saves the creator's default market for new projects (it never changes
 * existing projects or Shorts) and opens that mode. Morocco Mode always includes Global. */
export function ModeSwitch({ current, compact = false }: { current: "global" | "morocco"; compact?: boolean }) {
  const m = useMessages();
  const words = m.morocco;
  const router = useRouter();
  const { user, setUser } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const saved = defaultMode(user?.default_market);
  async function choose(mode: (typeof MODES)[number]) {
    if (mode.key === current && mode.key === saved) return;
    setBusy(mode.key);
    setError(null);
    try {
      // Saves the default for new projects (existing projects never change), then opens the mode.
      if (mode.key !== saved) setUser(await setDefaultMarket(mode.market));
      if (mode.key !== current) router.push(mode.href);
      setBusy(null);
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(null);
    }
  }
  if (compact) {
    return (
      <div className="min-w-0">
        <Menu
          label={words.modeSwitch.group}
          namedByContent
          triggerClassName="flex min-h-9 max-w-full items-center gap-2.5 rounded-control border border-border bg-transparent px-3 text-sm font-medium transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:min-h-11"
          trigger={
            <>
              <Globe aria-hidden="true" className="size-[18px] shrink-0" />
              <span className="truncate">
                <span className="max-sm:hidden">{words.modes.global} / {words.modes.morocco}</span>
                <span className="sm:hidden">{words.modes[saved]}</span>
              </span>
              <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
            </>
          }
          items={MODES.map((mode) => ({
            label: words.modes[mode.key],
            icon: mode.key === "global" ? Globe : Languages,
            disabled: !!busy || (current === mode.key && saved === mode.key),
            onSelect: () => void choose(mode),
          }))}
        />
        <span className="sr-only" role="status">{words.modeSwitch.newProjects(defaultModeLabel(saved, words.modes))}</span>
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3 max-sm:w-full max-sm:[&>div]:w-full max-sm:[&_button]:flex-1">
      <div role="group" aria-label={words.modeSwitch.group} className="inline-flex max-w-full gap-1 rounded-block border border-border bg-surface/80 p-1" title={words.modeSwitch.newProjects(defaultModeLabel(saved, words.modes))}>
        {MODES.map((mode) => (
          <button
            key={mode.key}
            type="button"
            aria-pressed={current === mode.key}
            disabled={busy !== null}
            onClick={() => void choose(mode)}
            className={`inline-flex items-center justify-center gap-2 rounded-control font-medium min-h-11 px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait ${
              current === mode.key ? "bg-surface-3 text-foreground shadow-[inset_0_0_0_1px_var(--border-strong)]" : "text-muted hover:text-foreground"
            }`}
          >
            {mode.key === "global" ? <Globe aria-hidden="true" className="size-4" /> : <Languages aria-hidden="true" className="size-4" />}
            {words.modes[mode.key]}
          </button>
        ))}
      </div>
      <StatusPill tone="success">{words.modeSwitch.globalIncluded}</StatusPill>
      <p className="text-small text-muted">{words.modeSwitch.newProjects(defaultModeLabel(saved, words.modes))}</p>
      {error ? <p role="alert" className="text-small text-rose-300">{error}</p> : null}
    </div>
  );
}

function SectionCard({ item }: { item: (typeof MOROCCO_SECTIONS)[number] }) {
  const words = useMessages().morocco.sections[item.key];
  const Icon = ICONS[item.key];
  return (
    <li className="min-w-0">
      <Card className="flex h-full flex-col gap-3">
        <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-block bg-surface-3 text-foreground">
          <Icon className="size-5" />
        </span>
        <div>
          <h3 className="text-title">{words.title}</h3>
          <p className="mt-1 text-sm text-pretty text-muted">{words.promise}</p>
        </div>
        <Link
          href={item.href}
          className="mt-auto inline-flex min-h-11 items-center gap-1.5 text-small font-medium text-accent-soft hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {words.cta}
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </Card>
    </li>
  );
}

function GlobalIncluded() {
  const words = useMessages().morocco.global;
  const links = [
    { href: "/projects", label: words.projects },
    { href: "/brand", label: words.brand },
    { href: "/shorts", label: words.shorts },
  ];
  return (
    <Card>
      <div className="flex items-start gap-4">
        <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-block bg-success/15 text-emerald-200">
          <Globe className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-section">{words.title}</h2>
          <p className="mt-1 text-sm text-pretty text-muted">{words.text}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {links.map((link) => (
              <li key={link.href}>
                <ButtonLink href={link.href} variant="secondary" size="sm">
                  {link.label}
                </ButtonLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}

/** Category names by code, in the interface language (the server's label for any other). */
function names(vocab: Markets | null, family: "visual" | "audio", words: Messages["morocco"]) {
  const list = family === "visual" ? vocab?.visual_categories : vocab?.audio_categories;
  return Object.fromEntries((list ?? []).map((c) => [c.code, words.categories[c.code] ?? c.label]));
}

/** Where assets come from, by code, in the interface language. */
function originNames(vocab: Markets | null, words: Messages["morocco"]) {
  return Object.fromEntries((vocab?.asset_origins ?? []).map((o) => [o.code, words.origins[o.code] ?? o.label]));
}

/** Your Moroccan visuals: real thumbnails, or an honest empty state with what to do. */
function LocalVisuals({ assets, vocab, limit }: { assets: KitAsset[]; vocab: Markets | null; limit?: number }) {
  const words = useMessages().morocco;
  if (!assets.length) {
    return (
      <EmptyState
        icon={ImageIcon}
        title={words.visualsEmpty.title}
        description={words.visualsEmpty.text}
        action={
          <>
            <ButtonLink href="/projects">{words.visualsEmpty.openProject}</ButtonLink>
            <ButtonLink href="/projects" variant="secondary">{words.visualsEmpty.browseGlobal}</ButtonLink>
          </>
        }
      />
    );
  }
  const categories = names(vocab, "visual", words);
  const origins = originNames(vocab, words);
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {assets.slice(0, limit).map((asset) => (
        <li key={asset.id} className="min-w-0">
          <Link
            href={`/projects/${asset.project.id}/assets`}
            className="group block rounded-block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span className="block aspect-video overflow-hidden rounded-block border border-border bg-surface-2">
              {asset.has_thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element -- owner-checked private thumbnail stream
                <img src={visualThumbnailUrl(asset.project.id, asset.id)} alt="" loading="lazy" className="size-full object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center text-subtle"><ImageIcon aria-hidden="true" className="size-6" /></span>
              )}
            </span>
            <span dir="auto" className="mt-2 block truncate text-sm font-medium text-foreground">{asset.display_name}</span>
            <span className="block truncate text-caption text-subtle">
              {labelLine(labelsOf({ ...asset, market: "global" }), { localLabel: null, categories, origins }) || asset.project.name}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function LocalSounds({ assets, vocab, limit }: { assets: KitAsset[]; vocab: Markets | null; limit?: number }) {
  const words = useMessages().morocco;
  if (!assets.length) {
    return (
      <EmptyState
        icon={Music}
        title={words.soundsEmpty.title}
        description={words.soundsEmpty.text}
        action={
          <>
            <ButtonLink href="/projects">{words.soundsEmpty.upload}</ButtonLink>
            <ButtonLink href="/projects" variant="secondary">{words.soundsEmpty.browseGlobal}</ButtonLink>
          </>
        }
      />
    );
  }
  const categories = names(vocab, "audio", words);
  const origins = originNames(vocab, words);
  return (
    <ul className="divide-y divide-border rounded-block border border-border">
      {assets.slice(0, limit).map((asset) => (
        <li key={asset.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <span className="min-w-0">
            <span dir="auto" className="block truncate text-sm font-medium text-foreground">{asset.display_name}</span>
            <span className="block text-caption text-subtle">
              {[asset.category ? categories[asset.category] : null, origins[asset.origin], asset.duration_seconds ? words.seconds(asset.duration_seconds.toLocaleString(currentFormatLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })) : null]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </span>
          <Link href={`/projects/${asset.project.id}`} className="inline-flex min-h-11 items-center text-small text-muted hover:text-foreground">
            {asset.project.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Formats({ limit }: { limit?: number }) {
  const words = useMessages().morocco.formats;
  const { data: starters, error } = useApi(loadFormats);
  const { data: mine } = useApi(listTemplates);
  if (error) return <ErrorState title={words.loadError} message={error} />;
  if (!starters) return <Skeleton className="h-40 rounded-card" />;
  const formats = starters.filter((s) => s.market === "ma").slice(0, limit);
  const yours = (mine ?? []).filter((t) => t.market === "ma");
  return (
    <div className="space-y-4">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {formats.map((format) => (
          <li key={format.key} className="min-w-0">
            <Card className="flex h-full flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-title">{format.label}</h3>
                <StatusPill tone="neutral">{words.curated}</StatusPill>
              </div>
              <p className="text-sm text-pretty text-muted">{format.description}</p>
              <ButtonLink href={`/brand/templates/new?start=${format.key}`} variant="secondary" size="sm" className="mt-auto self-start">
                {words.use}
              </ButtonLink>
            </Card>
          </li>
        ))}
      </ul>
      {yours.length ? (
        <p className="text-sm text-muted">
          {words.yours(yours.map((t) => words.quoted(t.name)).join(", "))}
          <Link href="/brand" className="text-accent-soft underline-offset-4 hover:underline">
            {words.openStudio}
          </Link>
        </p>
      ) : null}
      <p className="text-small text-subtle">{words.note}</p>
    </div>
  );
}

/** /morocco: Morocco Mode's front page — what is real today, with Global always one click away. */
export function MoroccoHomeView() {
  const words = useMessages().morocco.home;
  const visuals = useApi(loadVisuals);
  const sounds = useApi(loadSounds);
  const { data: vocab } = useApi(getMarkets);
  return (
    <>
      <PageHeader
        size="hero"
        title={words.title}
        description={words.description}
        action={
          <ButtonLink href="/projects/new?market=ma">
            <Plus aria-hidden="true" />
            {words.create}
          </ButtonLink>
        }
      >
        <div className="mt-6">
          <ModeSwitch current="morocco" />
        </div>
      </PageHeader>
      <div className="space-y-12">
        <section aria-labelledby="morocco-adds-heading">
          <SectionHeader id="morocco-adds-heading" title={words.addsTitle} description={words.addsText} />
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {MOROCCO_SECTIONS.map((item) => (
              <SectionCard key={item.key} item={item} />
            ))}
          </ul>
        </section>
        <section aria-labelledby="formats-heading">
          <SectionHeader id="formats-heading" title={words.formatsTitle} description={words.formatsText} />
          <Formats limit={3} />
        </section>
        <section aria-labelledby="local-visuals-heading">
          <SectionHeader
            id="local-visuals-heading"
            title={words.visualsTitle}
            actions={<ButtonLink href="/morocco/kit?tab=visuals" variant="ghost" size="sm">{words.openKit}</ButtonLink>}
          />
          {visuals.error ? (
            <ErrorState title={words.visualsError} message={visuals.error} onRetry={visuals.reload} />
          ) : visuals.data ? (
            <LocalVisuals assets={visuals.data.assets} vocab={vocab} limit={8} />
          ) : (
            <Skeleton className="h-32 rounded-card" />
          )}
        </section>
        <section aria-labelledby="local-sounds-heading">
          <SectionHeader id="local-sounds-heading" title={words.soundsTitle} />
          {sounds.error ? (
            <ErrorState title={words.soundsError} message={sounds.error} onRetry={sounds.reload} />
          ) : sounds.data ? (
            <LocalSounds assets={sounds.data.assets} vocab={vocab} limit={6} />
          ) : (
            <Skeleton className="h-24 rounded-card" />
          )}
        </section>
        <GlobalIncluded />
      </div>
    </>
  );
}

/** /morocco/kit: the creator's own local library — visuals, sounds, hooks and templates. */
export function CreatorKitView() {
  const m = useMessages();
  const words = m.morocco.kit;
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<KitTab>(kitTab(params.get("tab")));
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string | null>(null);
  const visuals = useApi(loadVisuals);
  const sounds = useApi(loadSounds);
  const { data: vocab } = useApi(getMarkets);
  const family = tab === "sounds" ? "audio" : "visual";
  const source = tab === "sounds" ? sounds : visuals;
  const categoryNames = useMemo(() => names(vocab, family, m.morocco), [vocab, family, m]);
  const filters = source.data ? kitFilters(source.data.assets, categoryNames) : [];
  const shown = (source.data?.assets ?? []).filter((asset) => kitMatches(asset, query, filter, categoryNames));
  return (
    <>
      <PageHeader title={words.title} back={{ href: "/morocco", label: m.morocco.home.title }} description={words.description} />
      <div className="space-y-6">
        <SegmentedControl
          wrap
          label={words.label}
          options={KIT_TABS.map((t) => ({ value: t.key, label: m.morocco.kitTabs[t.key] }))}
          value={tab}
          onChange={(value) => {
            setTab(value);
            setFilter(null);
            router.replace(`/morocco/kit?tab=${value}`, { scroll: false });
          }}
        />
        {tab === "visuals" || tab === "sounds" ? (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative sm:w-80">
                <label htmlFor="kit-search" className="sr-only">{words.search}</label>
                <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
                <input id="kit-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={words.searchPlaceholder} className={`${inputClasses} ps-9`} />
              </div>
              {filters.length ? (
                <SegmentedControl
                  wrap
                  size="sm"
                  label={words.filter}
                  options={[{ value: "", label: words.all }, ...filters.map((f) => ({ value: f.key, label: f.label }))]}
                  value={filter ?? ""}
                  onChange={(value) => setFilter(value || null)}
                />
              ) : null}
            </div>
            {source.error ? (
              <ErrorState title={words.loadError} message={source.error} onRetry={source.reload} />
            ) : !source.data ? (
              <Skeleton className="h-40 rounded-card" />
            ) : source.data.assets.length && !shown.length ? (
              <p className="text-sm text-muted">{words.noMatch}</p>
            ) : tab === "visuals" ? (
              <LocalVisuals assets={shown} vocab={vocab} />
            ) : (
              <LocalSounds assets={shown} vocab={vocab} />
            )}
          </>
        ) : tab === "hooks" ? (
          <Card>
            <h2 className="text-section">{words.hooksTitle}</h2>
            <p className="mt-2 text-sm text-pretty text-muted">
              {words.hooksBefore}
              <strong className="font-medium text-foreground">{words.hooksPath}</strong>
              {words.hooksAfter}
            </p>
            <ButtonLink href="/shorts" variant="secondary" size="sm" className="mt-4">
              {words.openShorts}
            </ButtonLink>
          </Card>
        ) : (
          <Formats />
        )}
        <GlobalIncluded />
      </div>
    </>
  );
}
