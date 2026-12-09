/** Filtering and wording for the library browser. Pure: unit-tested with node --test. */
import type { LibraryItem, LibraryKind } from "./library.ts";

/** A category's name: the interface's word for it (`names`, from the catalog), else the
 * category itself, capitalised (a category added to the library later). */
export const categoryLabel = (category: string, names: Readonly<Record<string, string>> = {}) =>
  names[category] ?? category.charAt(0).toUpperCase() + category.slice(1);

/** The categories of one kind, in the order they first appear in the catalogue. */
export function categoriesOf(items: readonly LibraryItem[], kind: LibraryKind): string[] {
  return [...new Set(items.filter((i) => i.kind === kind).map((i) => i.category))];
}

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Items of one kind matching the search (title, tags, category and its name in `names`) and
 * the chosen category. */
export function filterLibrary(
  items: readonly LibraryItem[],
  kind: LibraryKind,
  query: string,
  category: string | null,
  names: Readonly<Record<string, string>> = {},
): LibraryItem[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    if (item.kind !== kind || (category && item.category !== category)) return false;
    const haystack = fold([item.title, item.category, categoryLabel(item.category, names), ...item.tags].join(" "));
    return words.every((word) => haystack.includes(word));
  });
}

/** "0.6 s" or "1:24" */
export function lengthLabel(seconds: number | null): string {
  if (seconds == null) return "";
  if (seconds < 10) return `${(Math.round(seconds * 10) / 10).toFixed(1)} s`;
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
