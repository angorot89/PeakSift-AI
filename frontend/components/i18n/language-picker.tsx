"use client";

import { useId, useState } from "react";
import { useLocale, useMessages } from "@/components/i18n/i18n-provider";
import { selectClasses } from "@/components/ui/select-styles";
import { AVAILABLE_LOCALES, isLocale, LOCALE_NAMES } from "@/lib/i18n/locales";

/** Choose the interface language. Each language is named in itself, so anyone can find theirs. */
export function LanguagePicker({ label, compact = false }: { label?: string; compact?: boolean }) {
  const m = useMessages();
  const { locale, setLocale } = useLocale();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function choose(value: string) {
    if (!isLocale(value) || value === locale) return;
    setBusy(true);
    setFailed(false);
    try {
      await setLocale(value);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={compact ? "flex items-center gap-2" : "space-y-1.5"}>
      <label htmlFor={id} className={compact ? "text-xs text-muted" : "block text-sm font-medium text-foreground"}>
        {label ?? m.auth.languageLabel}
      </label>
      <div className={compact ? "w-36" : "max-w-xs"}>
        <select id={id} value={locale} disabled={busy} onChange={(event) => void choose(event.target.value)} className={selectClasses}>
          {AVAILABLE_LOCALES.map((code) => (
            <option key={code} value={code} lang={code}>
              {LOCALE_NAMES[code]}
            </option>
          ))}
        </select>
      </div>
      {failed ? (
        <p role="alert" className="text-xs text-rose-300">
          {m.common.thatDidNotWork}
        </p>
      ) : null}
    </div>
  );
}
