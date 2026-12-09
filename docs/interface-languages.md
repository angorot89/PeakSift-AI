# Interface languages

PeakSift's screens can be shown in **English** and **French**, and **Arabic** (Modern Standard
Arabic, right to left) is being added. Built from 9 December 2026 at the creator's instruction to
make Morocco Mode ready for Moroccan creators. The interface language is separate from everything
else: a project's market, the language of its videos and the captions never change with it.

## How it works

- **The preference.** `User.interface_language` (`en`, `fr`, `ar`; migration `00b33ba8454d`).
  `PATCH /auth/me {interface_language}` changes it; `POST /auth/register` accepts it, so an
  account starts in the language the sign-up page was shown in. Signed out, the last choice is
  remembered in the `peaksift_lang` cookie (a preference, readable by the page, never a token).
- **Where it applies.** `I18nProvider` (`components/i18n/i18n-provider.tsx`) wraps the signed-in
  app (`app/(app)/layout.tsx`) and the sign-in pages (`AuthCard`). Signed in, the account's
  language wins; signed out, the cookie's. It sets `<html lang dir>` and the date format
  (`setFormatLocale`). The marketing site is not wrapped and loads no catalog.
- **Catalogs.** `lib/i18n/en/` is the source: one file per area, plain strings and small
  functions for text with values (`minPasswordLength(n)`). `lib/i18n/fr/` has exactly the same
  shape, typed `Messages[...]`, so a missing entry or a parameter of the wrong type fails the
  build. English ships with the app; other catalogs are their own chunks, loaded the first time
  they are needed (a short spinner, once).
- **Components** read `useMessages()` and never hard-code words. Pure rules (`lib/*-rules.ts`)
  return kinds, not sentences, and the component words them.
- **Layout.** Touched components use logical classes (`ms-`, `me-`, `ps-`, `pe-`, `border-s`,
  `start-`, `text-start`) so Arabic mirrors without separate styles.
- **Areas.** One namespace per area: `common`, `shell`, `auth`, `settings`, `ui`, `status`,
  `home`, `project`, `editor`, `assets`, `autoEdit`, `shorts`, `publishing`, `schedule`, `brand`,
  `analytics`, `copilot`, `morocco`. Every signed-in screen and the sign-in pages read from them.
- **Rules libraries** (`lib/*-rules.ts`, `status.ts`, …) return kinds, or take the area's words as
  a parameter (English by default, so their tests still read real sentences).
- **Dates, numbers and sizes** follow the language through `lib/format.ts`
  (`currentFormatLocale()`, `formatBytes` → "1,4 Go", `formatDuration` → "14 min 3 s"); calendar
  weekday and month names come from `Intl`.
- **What stays as it is:** anything the creator wrote or said (names, transcripts, hook ideas,
  questions), text sent by the server (until it is translated there), the starter library's item
  names, caption preset names, the platform buttons drawn over the editor preview, and page titles
  in the browser tab (server metadata).
- **Checks.** `lib/i18n/catalog.test.ts`: every French entry exists, is written, uses every
  parameter, is not left in English (an entry may equal English only when every word in it is on
  the shared-word list: Shorts, Moments, Logo, Description…), uses typographic apostrophes and a
  no-break space before `? ! : ;`. `lib/i18n/locales.test.ts`: the language rules;
  `lib/format.test.ts`: units per language.

## French glossary

Formal *vous*. Product and platform names stay as they are (PeakSift, YouTube, TikTok, Instagram,
Shorts, Reels).

| English | French |
|---|---|
| Home | Accueil |
| Projects | Projets |
| Schedule | Planning |
| Analytics | Statistiques |
| Brand Studio | Studio de marque |
| Settings | Paramètres |
| Ask PeakSift | Demander à PeakSift |
| Upload | Importer |
| Short (a rendered vertical video) | Short |
| moment | moment |
| Log in / Log out | Se connecter / Se déconnecter |
| Assets (project tab) | Ressources |
| visuals / B-roll | visuels / plans de coupe |
| captions | sous-titres |
| template / brand | modèle / marque |
| render / draft | rendu / brouillon |
| publish / schedule a post | publier / programmer |
| hook | accroche |
| Auto Edit | Montage auto |
| Tighten / Censor / Effects | Resserrer / Censurer / Effets |
| Morocco Mode / market | Mode Maroc / marché |
| Waiting / Ready / Needs attention | En attente / Prêt / À vérifier |

## Review before launch

The French and Arabic catalogs were written for PeakSift, not by a professional translator. A
native speaker should read each catalog in context before launch; "Translations are new: tell us
if something reads wrong" stays under Settings → Language until then. Darija is never written by
PeakSift, in the interface or anywhere else.
