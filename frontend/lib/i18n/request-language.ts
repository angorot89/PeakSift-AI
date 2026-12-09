// The language the API is asked to write its own words in (error messages, next steps,
// PeakSift's answers). Pure (no React): set by the language provider, read by `lib/api.ts`,
// which sends it as `Accept-Language` on every request. The server answers in English when it
// has no catalog for the language.

import type { Locale } from "@/lib/i18n/locales";

let current: Locale = "en";

export function setRequestLanguage(locale: Locale): void {
  current = locale;
}

export function requestLanguage(): Locale {
  return current;
}
