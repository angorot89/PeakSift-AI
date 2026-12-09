/** What the sign-up page shows for the server's sign-up mode and the invite link, if any. Pure:
 * unit-tested with node. */

export type SignupMode = "open" | "invite" | "closed";

/** The secret of an invite link. Like reset links, it travels in the fragment (`#invite=…`),
 * which the browser never sends to a server. */
export function inviteFrom(hash: string): string | null {
  const invite = new URLSearchParams(hash.replace(/^#/, "")).get("invite");
  return invite && /^[A-Za-z0-9_-]{20,128}$/.test(invite) ? invite : null;
}

export type SignupView =
  | { kind: "loading" }
  | { kind: "form"; email: string | null; invite: string | null }
  | { kind: "closed" }
  | { kind: "invite-needed" }
  | { kind: "invite-invalid" };

/**
 * `invited` is the address the server gave for the invite: undefined while it is being asked,
 * null when the link is not valid. An invite is only checked while sign-ups are invite-only.
 */
export function signupView(mode: SignupMode | null, invite: string | null, invited: string | null | undefined): SignupView {
  if (mode === null) return { kind: "loading" };
  if (mode === "open") return { kind: "form", email: null, invite: null };
  if (mode === "closed") return { kind: "closed" };
  if (!invite) return { kind: "invite-needed" };
  if (invited === undefined) return { kind: "loading" };
  if (invited === null) return { kind: "invite-invalid" };
  return { kind: "form", email: invited, invite };
}
