import { apiFetch, postJson } from "@/lib/api";

export type User = {
  id: string;
  email: string;
  created_at: string;
  /** Where new projects are made for by default ("global" or a market such as "ma"). */
  default_market?: string;
  /** The creator opened the confirmation link sent to this address. */
  email_verified?: boolean;
  /** The interface language ("en", "fr" or "ar"). */
  interface_language?: string;
};

export type Credentials = { email: string; password: string };
/** Signing up may carry an invite link's secret (while sign-ups are invite-only). */
export type SignUp = Credentials & { invite?: string; interface_language?: string };

/** Where to send people once they are signed in. */
export const AFTER_AUTH_PATH = "/home";

/** Who is signed in, if anyone (200 either way, so a signed-out visit logs no failed request). */
export const getSession = () => apiFetch<{ user: User | null }>("/auth/session").then((session) => session.user);
export const register = (details: SignUp) => postJson<User>("/auth/register", details);
/** Who can create an account: anyone, only with an invite link, or no one. */
export const getSignupMode = () => apiFetch<{ mode: "open" | "invite" | "closed" }>("/auth/signup").then((r) => r.mode);
/** The address an invite link is for (404 when the link is not valid). */
export const checkInvite = (invite: string) => postJson<{ email: string }>("/auth/invite", { invite }).then((r) => r.email);
export const login = (credentials: Credentials) => postJson<User>("/auth/login", credentials);
export const logout = () => postJson<void>("/auth/logout", undefined);

/** The server's rule for a password (`Password` in schemas/user.py). */
export const MIN_PASSWORD_LENGTH = 8;
/** Change the password; every other session ends, this one continues. */
export const changePassword = (current: string, next: string) =>
  postJson<void>("/auth/password", { current_password: current, new_password: next });
/** Delete the account and everything in it, confirmed with the password. */
export const deleteAccount = (password: string) => postJson<void>("/auth/delete-account", { password });

/** Whether this server can email password reset links. */
export const getPasswordResetAvailability = () => apiFetch<{ available: boolean }>("/auth/password-reset");
/** Ask for a reset link; the answer is the same whether or not the account exists. */
export const requestPasswordReset = (email: string) => postJson<{ detail: string }>("/auth/password-reset", { email });
/** Choose a new password with the secret from the reset link. */
export const confirmPasswordReset = (token: string, newPassword: string) =>
  postJson<void>("/auth/password-reset/confirm", { token, new_password: newPassword });


/** Whether this server can send email (password resets, confirmation links). */
export const getMailAvailability = getPasswordResetAvailability;
/** Confirm the address with the secret from the emailed link. */
export const verifyEmail = (token: string) => postJson<void>("/auth/verify-email", { token });
/** Send a new confirmation link to the signed-in creator's address. */
export const resendVerification = () => postJson<{ detail: string }>("/auth/verify-email/resend", undefined);
