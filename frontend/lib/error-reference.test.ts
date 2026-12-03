import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { errorReference } from "./error-reference.ts";

describe("error pages", () => {
  it("show the server's reference, never the message", () => {
    const server = Object.assign(new Error("secret detail"), { digest: "1234567" });
    assert.equal(errorReference(server), "1234567");
    assert.equal(errorReference(new Error("secret detail")), null);
    assert.equal(errorReference("thrown text"), null);
    assert.equal(errorReference(Object.assign(new Error("x"), { digest: "" })), null);
  });
});
