// The language the API is asked to write its own words in (error messages, next steps,
// PeakSift's answers), and the few messages the browser writes itself when no answer came back
// (`networkWords`). Pure (no React): set by the language provider, read by `lib/api.ts` and the
// upload requests, which send the language as `Accept-Language`. The server answers in English
// when it has no catalog for the language.

import { common } from "./en/common.ts";
import type { Locale } from "./locales.ts";

type NetworkWords = typeof common.network;

let current: Locale = "en";
let words: NetworkWords = common.network;

export function setRequestLanguage(locale: Locale, network: NetworkWords = common.network): void {
  current = locale;
  words = network;
}

export function requestLanguage(): Locale {
  return current;
}

export function networkWords(): NetworkWords {
  return words;
}
