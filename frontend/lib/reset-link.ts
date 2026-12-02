/** The secret of a password reset link. It travels in the address's fragment (`#token=…`), which
 * the browser never sends to a server. Pure: unit-tested with node. */
export function resetTokenFrom(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, "")).get("token");
  return token && /^[A-Za-z0-9_-]{20,128}$/.test(token) ? token : null;
}

/** The login page's notice after an account action (`?account=deleted`, `?password=reset`). */
export function loginNotice(params: URLSearchParams): { title: string; text: string } | null {
  if (params.get("account") === "deleted") {
    return { title: "Your account was deleted", text: "Your projects, files and connections are gone. You can create a new account at any time." };
  }
  if (params.get("password") === "reset") {
    return { title: "Your password was changed", text: "You were signed out everywhere. Log in with your new password." };
  }
  return null;
}
