import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { arabicForm, plural } from "./plural.ts";

describe("Arabic plurals", () => {
  it("picks the CLDR form", () => {
    assert.deepEqual([0, 1, 2, 3, 10, 11, 99, 100, 102, 103, 111, 1.5].map(arabicForm), [
      "zero", "one", "two", "few", "few", "many", "many", "other", "other", "few", "many", "other",
    ]);
  });
  it("fills the number in", () => {
    const forms = { zero: "لا لحظات", one: "لحظة واحدة", two: "لحظتان", few: "{n} لحظات", many: "{n} لحظة", other: "{n} لحظة" };
    assert.equal(plural(5, forms), "5 لحظات");
    assert.equal(plural(2, forms), "لحظتان");
  });
});
