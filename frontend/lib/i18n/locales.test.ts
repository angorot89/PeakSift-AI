import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { direction, localeCookie, localeFromCookie, resolveLocale, supported } from "./locales.ts";

describe("interface languages", () => {
  it("the account's language wins when signed in, the browser's otherwise", () => {
    assert.equal(resolveLocale("fr", null), "fr");
    assert.equal(resolveLocale("en", "fr"), "en");
    assert.equal(resolveLocale(null, "fr"), "fr");
    assert.equal(resolveLocale(undefined, null), "en");
  });

  it("unknown or not-yet-offered languages fall back to English", () => {
    assert.equal(supported("ar"), "ar");
    assert.equal(supported("fr"), "fr");
    assert.equal(supported("es"), "en");
    assert.equal(supported("darija"), "en");
    assert.equal(supported(42), "en");
  });

  it("Arabic reads right to left", () => {
    assert.equal(direction("ar"), "rtl");
    assert.equal(direction("fr"), "ltr");
  });

  it("the preference cookie round-trips and ignores anything else", () => {
    const cookie = localeCookie("fr");
    assert.match(cookie, /^peaksift_lang=fr; Path=\/; Max-Age=\d+; SameSite=Lax$/);
    assert.equal(localeFromCookie(`a=1; ${cookie.split(";")[0]}; b=2`), "fr");
    assert.equal(localeFromCookie("peaksift_lang=xx"), null);
    assert.equal(localeFromCookie(""), null);
  });
});
