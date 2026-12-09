import { apiFetch } from "@/lib/api";
import type { User } from "@/lib/auth";
import type { Locale } from "@/lib/i18n/locales";

/** Save the interface language on the account (PATCH /auth/me). */
export const updateInterfaceLanguage = (language: Locale) =>
  apiFetch<User>("/auth/me", {
    method: "PATCH",
    body: JSON.stringify({ interface_language: language }),
    headers: { "Content-Type": "application/json" },
  });
