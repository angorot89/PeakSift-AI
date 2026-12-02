/** The company facts the Terms of Service and the Privacy Policy need. They are the operator's
 * settings, read when the site is built (the legal pages are static): a missing fact is shown as
 * a clearly labelled [placeholder], and the production image refuses to build without them
 * (`scripts/check-legal.ts`). Nothing here is invented. Pure: unit-tested with node. */

export const LEGAL_SETTINGS = {
  entity: "LEGAL_ENTITY",
  contactEmail: "LEGAL_CONTACT_EMAIL",
  postalAddress: "LEGAL_POSTAL_ADDRESS",
  country: "LEGAL_COUNTRY",
  courts: "LEGAL_COURTS",
  minimumAge: "LEGAL_MINIMUM_AGE",
  liabilityCap: "LEGAL_LIABILITY_CAP",
  backupDays: "LEGAL_BACKUP_DAYS",
  hosting: "LEGAL_HOSTING_PROVIDER",
  storage: "LEGAL_STORAGE_PROVIDER",
  aiProviders: "LEGAL_AI_PROVIDERS",
} as const;

export type LegalKey = keyof typeof LEGAL_SETTINGS;

/** What each missing fact reads as on the page. */
const PLACEHOLDERS: Record<LegalKey, string> = {
  entity: "PeakSift legal entity",
  contactEmail: "contact email",
  postalAddress: "postal address",
  country: "country",
  courts: "city of the courts",
  minimumAge: "minimum age",
  liabilityCap: "liability cap",
  backupDays: "number of days",
  hosting: "hosting provider",
  storage: "storage provider",
  aiProviders: "AI providers used in production",
};

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const WHOLE = /^\d{1,3}$/;

export type Legal = {
  /** Each fact as the page shows it: the setting, or its [placeholder]. */
  text: Record<LegalKey, string>;
  /** The settings that are missing or not usable (names only). */
  missing: string[];
  /** The owner confirmed the documents were reviewed (LEGAL_REVIEWED=true). */
  reviewed: boolean;
  /** "Last updated" on both documents. */
  updated: string;
};

function problem(key: LegalKey, value: string): boolean {
  if (key === "contactEmail") return !EMAIL.test(value);
  if (key === "minimumAge") return !WHOLE.test(value) || Number(value) < 13 || Number(value) > 21;
  if (key === "backupDays") return !WHOLE.test(value) || Number(value) < 1;
  return value.length > 300;
}

/** The legal facts from the environment (`process.env` when the site is built). */
export function legalFrom(env: Record<string, string | undefined>): Legal {
  const text = {} as Record<LegalKey, string>;
  const missing: string[] = [];
  for (const key of Object.keys(LEGAL_SETTINGS) as LegalKey[]) {
    const value = (env[LEGAL_SETTINGS[key]] ?? "").replace(/\s+/g, " ").trim();
    if (!value || problem(key, value)) {
      missing.push(LEGAL_SETTINGS[key]);
      text[key] = `[${PLACEHOLDERS[key]}]`;
    } else {
      text[key] = value;
    }
  }
  return {
    text,
    missing,
    reviewed: env.LEGAL_REVIEWED === "true" && missing.length === 0,
    updated: (env.LEGAL_UPDATED ?? "").trim() || "27 November 2026",
  };
}
