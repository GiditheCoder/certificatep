/**
 * Credentials from the sign-up form, kept in memory only (never in storage or
 * the URL) so the new account can be signed in automatically once its email
 * code is accepted. Lost on refresh, in which case the user signs in normally.
 */
let pending: { email: string; password: string } | null = null;

export const rememberPendingSignup = (email: string, password: string) => {
  pending = { email: email.trim().toLowerCase(), password };
};

/** Returns and forgets the credentials, if they belong to `email`. */
export const takePendingSignup = (email: string) => {
  const match = pending && pending.email === email.trim().toLowerCase() ? pending : null;
  pending = null;
  return match;
};
