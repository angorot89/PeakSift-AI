const DATE: Intl.DateTimeFormatOptions = { dateStyle: "medium" };
const DATE_TIME: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };
let formatLocale = "en-US";
let dateFormat = new Intl.DateTimeFormat(formatLocale, DATE);
let dateTimeFormat = new Intl.DateTimeFormat(formatLocale, DATE_TIME);

/** The tag the interface formats dates and numbers with ("en-US", "fr-MA", "ar-MA"). */
export function currentFormatLocale(): string {
  return formatLocale;
}

/** "a, b, c" — with the Arabic comma when the interface is in Arabic. */
export function joinList(items: readonly string[]): string {
  return items.join(formatLocale.startsWith("ar") ? "، " : ", ");
}

/** Format dates in the interface language (set by the language provider; English by default). */
export function setFormatLocale(tag: string): void {
  const next = tag === "en" ? "en-US" : tag;
  if (next === formatLocale) return;
  formatLocale = next;
  dateFormat = new Intl.DateTimeFormat(next, DATE);
  dateTimeFormat = new Intl.DateTimeFormat(next, DATE_TIME);
}

/** "Dec 2, 2:03 PM" from an ISO timestamp (when a version was made). */
export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

/** "Oct 12, 2026" from an ISO timestamp. */
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

const english = () => formatLocale === "en-US";

/** A number with its unit in the interface language ("1,4 Go", "14 min"). */
function unit(value: number, name: string, digits: number): string {
  return new Intl.NumberFormat(formatLocale, {
    style: "unit",
    unit: name,
    unitDisplay: "short",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/** "1.4 GB", "812.3 MB", "42 KB", "900 B" (French: "1,4 Go", "42 ko", "900 o"). */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return english() ? `${bytes} B` : unit(bytes, "byte", 0);
  const units = ["KB", "MB", "GB", "TB"];
  const names = ["kilobyte", "megabyte", "gigabyte", "terabyte"];
  let value = bytes / 1024;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  const digits = index === 0 ? 0 : 1;
  if (!english()) return unit(digits === 0 ? Math.round(value) : value, names[index], digits);
  return `${index === 0 ? Math.round(value) : value.toFixed(1)} ${units[index]}`;
}

/** "2h 14m 3s", "14m 3s", "45s" (French: "2 h 14 min 3 s"). */
export function formatDuration(seconds: number): string {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (!english()) {
    const parts = [h > 0 ? unit(h, "hour", 0) : null, h > 0 || m > 0 ? unit(m, "minute", 0) : null, unit(s, "second", 0)];
    return parts.filter(Boolean).join(" ");
  }
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

/** "00:03:18" — always HH:MM:SS so multi-hour videos line up. */
export function formatTimestamp(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

/** "29.97 fps" or "30 fps". */
export function formatFps(fps: number): string {
  return `${Number.isInteger(fps) ? fps : fps.toFixed(2)} fps`;
}
