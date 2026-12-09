// Hook ideas (V1.8), pure rules (no React; unit-tested): which languages to offer and in what
// order, and how to name an idea's kind and source. The server checks every suggestion. Names
// come from the interface catalog (English by default); ideas themselves are never translated.

import { morocco as englishMorocco } from "./i18n/en/morocco.ts";

/** The words hook ideas are named with (the interface's catalog). */
export type HookWords = typeof englishMorocco.hooks;

export type HookTarget = "original" | "darija_arabic" | "darija_latin" | "arabic" | "french" | "english";

export type HookIdea = {
  text: string;
  kind: "question" | "reaction" | "curiosity" | "story" | "lesson" | "comparison" | "local_context" | "direct";
  language: string;
  script: "arabic" | "latin" | "mixed";
  method: "transcript" | "transliteration" | "local_ai";
  /** The transcript sentence it comes from (transcript) or rephrases (local AI). */
  source: string;
  meaning: string | null;
};

export type HookIdeas = {
  target: HookTarget;
  language: { chosen: string; detected: { language: string; label: string } };
  market: string;
  ideas: HookIdea[];
  note: "unavailable" | "none_grounded" | "unsupported" | null;
};

/** The language choices, in a sensible order — never forcing Darija: "From your clip" (the
 * original language) always comes first; Darija leads the rest only when the project is in
 * Darija or mixed, or made for Morocco. */
export function hookTargets(
  market: string,
  language: string | null,
  words: HookWords = englishMorocco.hooks,
): { key: HookTarget; label: string }[] {
  const darijaFirst = language === "darija" || language === "mixed" || market === "ma";
  const rest: HookTarget[] = darijaFirst
    ? ["darija_arabic", "darija_latin", "french", "arabic", "english"]
    : ["english", "french", "arabic", "darija_arabic", "darija_latin"];
  return (["original", ...rest] as HookTarget[]).map((key) => ({ key, label: words.targets[key] }));
}

export const kindLabel = (kind: HookIdea["kind"], words: HookWords = englishMorocco.hooks) => words.kinds[kind] ?? words.idea;

export function methodLabel(idea: HookIdea, words: HookWords = englishMorocco.hooks): string {
  return words.methods[idea.method] ?? words.methods.local_ai;
}

export function noteText(note: HookIdeas["note"], words: HookWords = englishMorocco.hooks): string | null {
  return note ? (words.notes[note] ?? null) : null;
}

/** The HTML lang of an idea (for screen readers and Arabic shaping). */
export function langOf(idea: Pick<HookIdea, "language" | "script">): string | undefined {
  if (idea.script === "arabic") return "ar";
  return { french: "fr", english: "en" }[idea.language];
}
