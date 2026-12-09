// Morocco Mode (V1.8): Global PeakSift plus Moroccan context. Pure rules, no React; unit-tested
// with node --test.
//
// Morocco Mode *extends* Global — every Global tool, template and asset stays available. Each
// section shows only what really exists: the creator's own Moroccan visuals and sounds, the
// curated Morocco formats, hook ideas from the clip's own words. Nothing is called "trending":
// PeakSift has no trend source, and no figures, places or sounds are invented.

import { morocco as englishMorocco } from "./i18n/en/morocco.ts";

export type MoroccoSectionKey = "darija_hooks" | "local_templates" | "local_assets" | "local_sounds" | "ask";

export type MoroccoSection = {
  key: MoroccoSectionKey;
  /** In English; screens read the words from the catalog (`morocco.sections[key]`). */
  title: string;
  /** What it does today, in creator words. */
  promise: string;
  /** Where it lives. */
  href: string;
  cta: string;
};

const SECTION_HREFS: Record<MoroccoSectionKey, string> = {
  darija_hooks: "/projects",
  local_templates: "/morocco/kit?tab=templates",
  local_assets: "/morocco/kit?tab=visuals",
  local_sounds: "/morocco/kit?tab=sounds",
  ask: "/projects",
};

export const MOROCCO_SECTIONS: MoroccoSection[] = (Object.keys(SECTION_HREFS) as MoroccoSectionKey[]).map((key) => ({
  key,
  ...englishMorocco.sections[key],
  href: SECTION_HREFS[key],
}));

export type KitTab = "visuals" | "sounds" | "hooks" | "templates";

export const KIT_TABS: { key: KitTab; label: string }[] = (["visuals", "sounds", "hooks", "templates"] as const).map((key) => ({
  key,
  label: englishMorocco.kitTabs[key],
}));

export const kitTab = (value: string | null): KitTab => KIT_TABS.find((t) => t.key === value)?.key ?? "visuals";

type Labelled = { category: string | null; location?: string | null };

/** Filters come only from the metadata the creator's assets really carry (empty when none). */
export function kitFilters(assets: Labelled[], categoryNames: Record<string, string>): { key: string; label: string }[] {
  const seen = new Map<string, string>();
  for (const asset of assets) {
    if (asset.category) seen.set(`category:${asset.category}`, categoryNames[asset.category] ?? asset.category);
    if (asset.location) seen.set(`location:${asset.location}`, asset.location);
  }
  return [...seen].map(([key, label]) => ({ key, label })).sort((a, b) => a.label.localeCompare(b.label));
}

type Searchable = Labelled & { display_name: string; tags?: string[]; description?: string };

const fold = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase();

/** A kit item matches every word of the query (name, tags, description, category, location) and
 * the chosen filter. */
export function kitMatches(item: Searchable, query: string, filter: string | null, categoryNames: Record<string, string>): boolean {
  if (filter) {
    const [kind, value] = filter.split(":");
    if (kind === "category" && item.category !== value) return false;
    if (kind === "location" && item.location !== value) return false;
  }
  const words = fold(query).split(/\s+/).filter(Boolean);
  const haystack = fold(
    [item.display_name, ...(item.tags ?? []), item.description ?? "", item.category ? categoryNames[item.category] ?? "" : "", item.location ?? ""].join(" "),
  );
  return words.every((word) => haystack.includes(word));
}

/** Local first, then global: the order matches are shown in (a stable sort; nothing is dropped). */
export function localFirst<T extends { local: boolean }>(items: T[]): T[] {
  return [...items.filter((item) => item.local), ...items.filter((item) => !item.local)];
}

/** Where the mode switch leads, and the default market it saves. */
export const MODES = [
  { key: "global", market: "global", href: "/home", label: englishMorocco.modes.global },
  { key: "morocco", market: "ma", href: "/morocco", label: englishMorocco.modes.morocco },
] as const;

/** The mode a creator's saved default market stands for (new projects start in it). */
export const defaultMode = (market: string | null | undefined): (typeof MODES)[number]["key"] =>
  MODES.find((mode) => mode.market === market)?.key ?? "global";

export const defaultModeLabel = (key: (typeof MODES)[number]["key"], words: Record<(typeof MODES)[number]["key"], string> = englishMorocco.modes): string =>
  words[key];

/** The words for markets, languages and asset labels (the interface catalog's `morocco`). */
export type VocabularyWords = Pick<typeof englishMorocco, "markets" | "languages" | "languageNames" | "detected">;

/** A market's name in the interface language ("Morocco"); the server's name for any other. */
export const marketName = (code: string, fallback: string, words: VocabularyWords = englishMorocco): string =>
  words.markets[code] ?? fallback;

/** A content language's name ("Darija (Moroccan Arabic)"); the server's label for any other. */
export const languageName = (code: string, fallback: string, words: VocabularyWords = englishMorocco): string =>
  words.languages[code] ?? fallback;

/** The hedged detection in words ("Likely Darija", "Possibly mixed (Darija, French)"), never
 * certain; the server's own label when a language is not known here. */
export function detectedLabel(
  detected: { language: string; confidence: "likely" | "possible"; languages: string[]; label: string },
  words: VocabularyWords = englishMorocco,
): string {
  const likely = detected.confidence === "likely";
  if (detected.language === "mixed") {
    const names = detected.languages.map((code) => words.languageNames[code] ?? code).join(", ");
    return likely ? words.detected.likelyMixed(names) : words.detected.possiblyMixed(names);
  }
  const name = words.languageNames[detected.language];
  if (!name) return detected.label;
  return likely ? words.detected.likely(name) : words.detected.possibly(name);
}
