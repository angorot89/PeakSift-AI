// Reviewing found moments: the four filters, what each asks the API for, and its empty state.
// Returns kinds; the screen words them from the `project` catalog.

export type MomentFilter = "all" | "top" | "saved" | "dismissed";
export type MomentCounts = { active: number; top: number; saved: number; dismissed: number };

export const MOMENT_FILTERS: MomentFilter[] = ["all", "top", "saved", "dismissed"];

/** The listing query for a filter: "All" leaves dismissed moments out (they have their own filter). */
export function momentQuery(filter: MomentFilter): { view?: "active" | "top"; decision?: "saved" | "dismissed" } {
  if (filter === "all") return { view: "active" };
  if (filter === "top") return { view: "top" };
  return { decision: filter };
}

export function momentCount(counts: MomentCounts, filter: MomentFilter): number {
  return filter === "all" ? counts.active : counts[filter];
}

export type EmptyMoments = "allDismissed" | "noneFound" | "noTop" | "noSaved" | "noDismissed";

/** What an empty filter says (a kind), and which filter (if any) to offer instead. */
export function emptyMoments(filter: MomentFilter, counts: MomentCounts): { kind: EmptyMoments; offer?: MomentFilter } {
  if (filter === "all") return counts.dismissed > 0 ? { kind: "allDismissed", offer: "dismissed" } : { kind: "noneFound" };
  if (filter === "top") return { kind: "noTop", offer: counts.active > 0 ? "all" : undefined };
  if (filter === "saved") return { kind: "noSaved" };
  return { kind: "noDismissed" };
}

const CATEGORIES = ["humor", "reaction", "story", "insight", "conflict", "emotional", "hot_take", "explanation"] as const;
export type MomentCategory = (typeof CATEGORIES)[number] | "other";

/** A moment's type ("hot_take" is worded "Hot take"); unknown types are "other" ("Moment"). */
export const momentCategory = (category: string): MomentCategory =>
  (CATEGORIES as readonly string[]).includes(category) ? (category as MomentCategory) : "other";
