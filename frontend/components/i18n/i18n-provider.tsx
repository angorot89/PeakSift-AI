"use client";

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { setFormatLocale } from "@/lib/format";
import { en } from "@/lib/i18n/en";
import {
  DEFAULT_LOCALE,
  direction,
  INTL_LOCALE,
  localeCookie,
  localeFromCookie,
  resolveLocale,
  type Locale,
} from "@/lib/i18n/locales";
import type { Messages } from "@/lib/i18n/messages";
import { updateInterfaceLanguage } from "@/lib/i18n/preference";
import { setRequestLanguage } from "@/lib/i18n/request-language";

// English ships with the app; other catalogs are their own chunks, loaded only when chosen.
const CATALOGS: Record<Exclude<Locale, "en">, () => Promise<Messages>> = {
  fr: () => import("@/lib/i18n/fr").then((module) => module.fr),
  ar: () => Promise.resolve(en), // offered once its catalog exists (AVAILABLE_LOCALES)
};

type I18nValue = {
  locale: Locale;
  messages: Messages;
  /** Show the interface in another language: remembered on this browser and on the account. */
  setLocale: (locale: Locale) => Promise<void>;
};

const I18nContext = createContext<I18nValue>({ locale: DEFAULT_LOCALE, messages: en, setLocale: async () => {} });

const noSubscription = () => () => {};
const cookieLocale = () => localeFromCookie(document.cookie);
const noCookie = () => null;

/**
 * The interface language for the signed-in app and the sign-in pages. Signed in, it is the
 * account's (`interface_language`); otherwise the last one chosen on this browser. Sets
 * `<html lang dir>` and the date and number formats. While another language's catalog loads,
 * `loading` is shown instead of the page (only the first time it is needed).
 */
export function I18nProvider({ children, loading = null }: { children: ReactNode; loading?: ReactNode }) {
  const { user, status, setUser } = useAuth();
  const remembered = useSyncExternalStore(noSubscription, cookieLocale, noCookie);
  const [chosen, setChosen] = useState<Locale | null>(null);
  const [catalogs, setCatalogs] = useState<Partial<Record<Locale, Messages>>>({ en });

  const locale =
    status === "authenticated"
      ? resolveLocale(user?.interface_language, null)
      : resolveLocale(null, chosen ?? remembered);
  const messages = catalogs[locale];

  useEffect(() => {
    if (locale === "en" || catalogs[locale]) return;
    let cancelled = false;
    CATALOGS[locale]().then((loaded) => {
      if (!cancelled) setCatalogs((current) => ({ ...current, [locale]: loaded }));
    });
    return () => {
      cancelled = true;
    };
  }, [locale, catalogs]);

  useEffect(() => {
    if (!messages) return;
    const root = document.documentElement;
    root.lang = locale;
    root.dir = direction(locale);
    // The sign-in pages open in the account's language next time too.
    if (status === "authenticated" && localeFromCookie(document.cookie) !== locale) document.cookie = localeCookie(locale);
  }, [locale, messages, status]);

  const setLocale = useCallback(
    async (next: Locale) => {
      document.cookie = localeCookie(next);
      setChosen(next);
      if (status === "authenticated") setUser(await updateInterfaceLanguage(next));
    },
    [status, setUser],
  );

  if (!messages) return <>{loading}</>;
  // Formatting and the API's own words follow the language being rendered (module settings
  // read at call time).
  setFormatLocale(INTL_LOCALE[locale]);
  setRequestLanguage(locale);
  return <I18nContext.Provider value={{ locale, messages, setLocale }}>{children}</I18nContext.Provider>;
}

/** The interface language and its setter. */
export function useLocale() {
  const { locale, setLocale } = useContext(I18nContext);
  return { locale, setLocale };
}

/** The catalog of the interface language (English outside the provider). */
export function useMessages(): Messages {
  return useContext(I18nContext).messages;
}
