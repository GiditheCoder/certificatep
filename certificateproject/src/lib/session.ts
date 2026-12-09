import type { Admin, StaffRole, User } from "@/types/api";

/**
 * The signed-in session (applicant or staff), kept under the same localStorage
 * keys the legacy screens read, so old and new code stay in sync during the port.
 */
const TOKEN_KEY = "token";
const USER_KEY = "user";

export type SessionUser = User | Admin;
export type Role = "applicant" | StaffRole;

export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY);

export const getSessionUser = (): SessionUser | null => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
};

/** Staff accounts carry a `role`; applicant accounts do not. */
export const getRole = (user: SessionUser | null = getSessionUser()): Role | null => {
  if (!user) return null;
  return "role" in user && (user.role === "admin" || user.role === "super_admin") ? user.role : "applicant";
};

export const isStaffRole = (role: Role | null): role is StaffRole =>
  role === "admin" || role === "super_admin";

export const isAuthenticated = (): boolean => Boolean(getToken() && getSessionUser());

export const setSession = (token: string, user: SessionUser): void => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearSession = (): void => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

/** Landing page for each kind of account. */
export const homePathFor = (role: Role): string =>
  role === "super_admin" ? "/adminspec" : role === "admin" ? "/officialscreen" : "/dashboard";

/** Where to send someone to sign in, based on the kind of account they had. */
export const loginPathFor = (role: Role | null): string => (isStaffRole(role) ? "/official" : "/login");
