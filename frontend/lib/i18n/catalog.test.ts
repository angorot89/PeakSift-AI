import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { en } from "./en/index.ts";
import { fr } from "./fr/index.ts";

type Tree = { [key: string]: string | ((...args: never[]) => string) | Tree };

/** Every entry as [path, value]. */
function leaves(tree: Tree, prefix = ""): [string, string | ((...args: never[]) => string)][] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "object" ? leaves(value, `${prefix}${key}.`) : [[`${prefix}${key}`, value] as [string, typeof value]],
  );
}

// Words written the same in French (names, and words French shares or borrows). An entry may be
// identical to English only when every word in it is one of these, so a sentence left in English
// still fails.
const SHARED_WORDS = new Set(
  (
    "Shorts Short Clips Moments Moment Navigation Global Source Style Notifications Timeline " +
    "pauses version Version Image image Images Portrait Description M Transition Transitions " +
    "Volume Stickers Suspense Tags public hashtags mentions Focus Pop Logo Conversation " +
    "Suggestion Darija Architecture Question Mode"
  ).split(" "),
);

function sharedWithFrench(text: string): boolean {
  const words = text.replace(/«\d+»/g, " ").match(/[\p{L}]+/gu) ?? [];
  return words.length > 0 && words.every((word) => SHARED_WORDS.has(word));
}

function sample(value: string | ((...args: never[]) => string)): string {
  if (typeof value === "string") return value;
  return (value as (...args: unknown[]) => string)(...Array.from({ length: value.length }, (_, i) => `«${i}»`));
}

describe("catalogs", () => {
  const english = new Map(leaves(en as unknown as Tree));
  const french = new Map(leaves(fr as unknown as Tree));

  it("French has exactly the English entries, with the same parameters", () => {
    assert.deepEqual([...french.keys()].sort(), [...english.keys()].sort());
    for (const [path, value] of english) {
      const other = french.get(path)!;
      assert.equal(typeof other, typeof value, path);
      if (typeof value === "function") assert.equal((other as () => string).length, value.length, path);
    }
  });

  it("every French entry is written, uses every parameter, and is not left in English", () => {
    for (const [path, value] of french) {
      const text = sample(value);
      assert.ok(text.trim().length > 0, `${path} is empty`);
      if (typeof value === "function") {
        for (let i = 0; i < value.length; i += 1) assert.ok(text.includes(`«${i}»`), `${path} drops parameter ${i}`);
      }
      if (!sharedWithFrench(text)) assert.notEqual(text, sample(english.get(path)!), `${path} is still in English`);
    }
  });

  it("French uses typographic apostrophes and a no-break space before ? ! : ;", () => {
    for (const [path, value] of french) {
      const text = sample(value);
      assert.ok(!/[A-Za-zÀ-ÿ]'[A-Za-zÀ-ÿ]/.test(text), `${path} uses a straight apostrophe`);
      assert.ok(!/[^\u00a0][?!:;](\s|$)/.test(text), `${path} needs a no-break space before ?!:;`);
    }
  });
});
