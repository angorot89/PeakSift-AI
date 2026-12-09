// The languages PeakSift's interface is written in, and how each one is shown. Pure (no React):
// unit-tested with node --test.
//
// The interface language is a creator preference (`User.interface_language`), separate from a
// project's market and the language of its videos. Signed out, the last choice is remembered in
// a plain preference cookie (never a token) so the sign-in pages open in it.

export type Locale = "en" | "fr" | "ar";

/** Every language the server accepts, in the order the picker lists them. */
export const LOCALES: readonly Locale[] = ["en", "fr", "ar"];

/** Languages whose catalog is complete enough to offer. */
export const AVAILABLE_LOCALES: readonly Locale[] = ["en", "fr", "ar"];

/** Each language named in itself, as pickers show it. */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  ar: "العربية",
};

/** The tag dates and numbers are formatted with (Morocco's conventions, Latin digits). */
export const INTL_LOCALE: Record<Locale, string> = {
  en: "en",
  fr: "fr-MA",
  ar: "ar-MA",
};

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_COOKIE = "peaksift_lang";
const ONE_YEAR = 60 * 60 * 24 * 365;

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** A language we can show: unknown or not-yet-offered languages fall back to English. */
export function supported(value: unknown): Locale {
  return isLocale(value) && AVAILABLE_LOCALES.includes(value) ? value : DEFAULT_LOCALE;
}

export function direction(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** The language remembered in a `document.cookie` string, if any. */
export function localeFromCookie(cookie: string): Locale | null {
  for (const part of cookie.split(";")) {
    const [name, value] = part.trim().split("=");
    if (name === LOCALE_COOKIE && isLocale(value)) return value;
  }
  return null;
}

/** The cookie that remembers a language on this browser (a preference, readable by the page). */
export function localeCookie(locale: Locale): string {
  return `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax`;
}

/** Signed in, the account's language wins; signed out, this browser's; otherwise English. */
export function resolveLocale(accountLanguage: string | null | undefined, cookieLanguage: Locale | null): Locale {
  if (accountLanguage) return supported(accountLanguage);
  return supported(cookieLanguage);
}
