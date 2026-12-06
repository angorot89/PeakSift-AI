import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inviteFrom, signupView } from "./signup-rules.ts";

const SECRET = "a".repeat(43);

describe("sign-up", () => {
  it("reads the invite from the fragment only when it looks like one", () => {
    assert.equal(inviteFrom(`#invite=${SECRET}`), SECRET);
    assert.equal(inviteFrom("#invite=short"), null);
    assert.equal(inviteFrom(`#invite=${SECRET}<script>`), null);
    assert.equal(inviteFrom(""), null);
  });

  it("shows the form when sign-ups are open, whatever the link", () => {
    assert.deepEqual(signupView("open", SECRET, undefined), { kind: "form", email: null, invite: null });
  });

  it("says so when sign-ups are closed", () => {
    assert.equal(signupView("closed", SECRET, "me@example.com").kind, "closed");
  });

  it("while invite-only: needs a link, checks it, then fills in its address", () => {
    assert.equal(signupView("invite", null, undefined).kind, "invite-needed");
    assert.deepEqual(signupView("invite", SECRET, undefined), { kind: "loading" });
    assert.equal(signupView("invite", SECRET, null).kind, "invite-invalid");
    assert.deepEqual(signupView("invite", SECRET, "me@example.com"), { kind: "form", email: "me@example.com", invite: SECRET });
  });

  it("waits for the mode before showing anything", () => {
    assert.deepEqual(signupView(null, null, undefined), { kind: "loading" });
  });
});
