import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loginNotice, resetTokenFrom } from "./reset-link.ts";

describe("password reset links", () => {
  it("reads the secret from the fragment only when it looks like one", () => {
    const secret = "hIYPTfL71-AbQ8px7P7F7Ud30XYB8nCQBBxxZf4STe0";
    assert.equal(resetTokenFrom(`#token=${secret}`), secret);
    assert.equal(resetTokenFrom(`token=${secret}`), secret);
    assert.equal(resetTokenFrom("#token=short"), null);
    assert.equal(resetTokenFrom("#token=<script>alert(1)</script>xxxxxxxxxxxx"), null);
    assert.equal(resetTokenFrom(""), null);
  });

  it("words the login page's notices", () => {
    assert.equal(loginNotice(new URLSearchParams("account=deleted"))?.title, "Your account was deleted");
    assert.equal(loginNotice(new URLSearchParams("password=reset"))?.title, "Your password was changed");
    assert.equal(loginNotice(new URLSearchParams("next=/home")), null);
  });
});
