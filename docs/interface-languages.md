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

## The server's own words

Error messages, next steps, content strategy, insights, market and format names, Ask PeakSift's
own answers, Auto Edit's notes and the account emails are written by the server, in the same
language.

- **The request's language.** `lib/api.ts` (and the upload requests) send `Accept-Language`
  with the interface language (`lib/i18n/request-language.ts`, set by `I18nProvider`).
  `LanguageMiddleware` (`app/core/i18n.py`) negotiates it (q-values; `fr-MA` is French, `ar-MA`
  Arabic; a language without a catalog is English) into a context variable.
- **Templates.** English is the source: `tr("… {name} …", name=…)` looks the sentence up in
  the active catalog (`app/i18n/fr.py`, English → French; `app/i18n/ar/`, English → Arabic) and
  fills in the values; `trn(n, one, other)` picks the plural by the language's rule (French: from
  2). Arabic has six forms, so each pair is catalogued once in `ar.PLURALS`, keyed by the English
  plural, with every form written out (`ar.form(n)` picks it). Module-level constants are
  `marked(…)` and translated where shown. Without a request (workers, emails) the language is
  explicit: `tr_for(user.interface_language, …)` or `with using_language(…)`.
- **Errors.** The `HTTPException` handler translates a string `detail` (and each `msg` of a list
  detail); 422s translate our own validators' messages after pydantic's `Value error, `; the
  500 and 503 messages too. Stored failure messages that are fixed sentences are shown
  translated at read time (`schemas/translated.py`).
- **What is stored keeps its language.** Auto Edit notes and explanations are written in the
  owner's interface language when the plan is made; Ask PeakSift's answers in the language of
  the question (a question in no clear language follows the interface language); job failure messages, B-roll reasons and Find Clips rationales in English.
  Insight sentences are stored in English and rebuilt from their figures in other languages.
  Keys, enums, fingerprints and snapshots never contain translated words.
- **Checks.** `tests/test_server_language.py` reads the code (`tests/i18n_catalog.py`): every
  `tr`/`trn`/`marked` template and every literal `detail=` in `app/api` has a French entry,
  every entry is used, keeps its `{placeholders}` and follows the typography rules; an f-string
  `detail=` fails. `python -m tests.i18n_catalog [paths]` prints the same problems without the
  test database. The Arabic catalog has the same check (`check_arabic`): every template has an
  entry or, for a plural pair, all six forms; placeholders kept; Arabic letters; Arabic
  punctuation (، ؛ ؟).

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
