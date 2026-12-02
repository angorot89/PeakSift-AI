import { apiFetch, postJson } from "@/lib/api";

export type User = {
  id: string;
  email: string;
  created_at: string;
  /** Where new projects are made for by default ("global" or a market such as "ma"). */
  default_market?: string;
};

export type Credentials = { email: string; password: string };

/** Where to send people once they are signed in. */
export const AFTER_AUTH_PATH = "/home";

/** Who is signed in, if anyone (200 either way, so a signed-out visit logs no failed request). */
export const getSession = () => apiFetch<{ user: User | null }>("/auth/session").then((session) => session.user);
export const register = (credentials: Credentials) => postJson<User>("/auth/register", credentials);
export const login = (credentials: Credentials) => postJson<User>("/auth/login", credentials);
export const logout = () => postJson<void>("/auth/logout", undefined);

/** The server's rule for a password (`Password` in schemas/user.py). */
export const MIN_PASSWORD_LENGTH = 8;
/** Change the password; every other session ends, this one continues. */
export const changePassword = (current: string, next: string) =>
  postJson<void>("/auth/password", { current_password: current, new_password: next });
/** Delete the account and everything in it, confirmed with the password. */
export const deleteAccount = (password: string) => postJson<void>("/auth/delete-account", { password });
