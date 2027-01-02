export type ProjectSort = "newest" | "oldest" | "name";

export function normalize(value: string) {
  // Fold accents and Arabic vocalization without stripping non-Latin text.
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

export function matchingProjects<T extends { name: string; created_at: string }>(
  projects: T[], query: string, sort: ProjectSort, locale: string,
): T[] {
  const needle = normalize(query);
  const matching = projects.filter(({ name }) => normalize(name).includes(needle));
  if (sort === "name") {
    const title = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
    return matching.sort((a, b) => title.compare(a.name, b.name));
  }
  const direction = sort === "oldest" ? 1 : -1;
  return matching.sort((a, b) => direction * (Date.parse(a.created_at) - Date.parse(b.created_at)));
}
