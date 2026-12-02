/** What a version changed compared with the version before it, read from their summaries
 * ("Split facecam · Pop captions · Bottom · Music"). Pure: unit-tested with node. */

const parts = (summary: string) =>
  summary
    .split(" · ")
    .map((part) => part.trim())
    .filter(Boolean);

/** The parts `current` has that `previous` did not (added) and the other way round (removed). */
export function summaryChanges(current: string, previous: string | null): { added: string[]; removed: string[] } {
  if (previous === null) return { added: [], removed: [] };
  const now = parts(current);
  const before = parts(previous);
  return {
    added: now.filter((part) => !before.includes(part)),
    removed: before.filter((part) => !now.includes(part)),
  };
}

/** Version numbers for a newest-first list: the newest is `total`, counting down. */
export function versionNumbers(count: number, total: number): number[] {
  const newest = Math.max(total, count);
  return Array.from({ length: count }, (_, index) => newest - index);
}
