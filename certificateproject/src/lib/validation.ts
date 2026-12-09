import { z } from "zod";

/**
 * Shared field rules (zod). Forms build their schemas from these so the same
 * input is checked the same way everywhere.
 */

// ---------------------------------------------------------------- password

/** Each rule is shown live under "new password" fields (see PasswordRules). */
export const PASSWORD_RULES = [
  { id: "length", label: "At least 8 characters", test: (value: string) => value.length >= 8 },
  { id: "letter", label: "A letter (a–z or A–Z)", test: (value: string) => /[A-Za-z]/.test(value) },
  { id: "number", label: "A number (0–9)", test: (value: string) => /\d/.test(value) },
  { id: "special", label: "A special character (e.g. ! @ # $ %)", test: (value: string) => /[^A-Za-z0-9\s]/.test(value) },
  { id: "spaces", label: "No spaces", test: (value: string) => value.length > 0 && !/\s/.test(value) },
] as const;

export const isStrongPassword = (value: string) => PASSWORD_RULES.every((rule) => rule.test(value));

/** For new passwords (sign-up, reset, change). Sign-in accepts any existing password. */
export const strongPassword = z
  .string()
  .min(1, "Password is required.")
  .refine(isStrongPassword, "Use 8+ characters with a letter, a number and a special character, and no spaces.");

// ---------------------------------------------------------------- identity

export const email = z
  .string()
  .trim()
  .min(1, "Email is required.")
  .pipe(z.email("Enter a valid email address, e.g. name@example.com."));

/** Strips spaces, dashes and brackets, which people often type in phone numbers. */
export const normalizePhone = (value: string) => value.replace(/[\s\-()]/g, "");

/** Nigerian mobile number: 080…, 081…, 070…, 090…, 091… (11 digits) or +234 / 234 followed by 10 digits. */
const NIGERIAN_MOBILE = /^(?:0|\+?234)[789][01]\d{8}$/;

export const phone = z
  .string()
  .trim()
  .min(1, "Phone number is required.")
  .transform(normalizePhone)
  .refine((value) => NIGERIAN_MOBILE.test(value), "Enter a valid Nigerian mobile number, e.g. 08012345678 or +2348012345678.");

/** The 11-digit local form (080…), which the backend's examples use. */
export const toLocalPhone = (value: string) => {
  const digits = normalizePhone(value).replace(/^\+/, "");
  return digits.startsWith("234") ? `0${digits.slice(3)}` : digits;
};

export const personName = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .min(2, `${label} must be at least 2 characters.`)
    .max(50, `${label} must be at most 50 characters.`)
    .regex(/^[A-Za-zÀ-ÿ' -]+$/, `${label} can only contain letters, spaces, hyphens and apostrophes.`);

/** Full names (applicant, parents, community head): several words allowed. */
export const fullName = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .min(3, `${label} must be at least 3 characters.`)
    .max(100, `${label} must be at most 100 characters.`)
    .regex(/^[A-Za-zÀ-ÿ'.\- ]+$/, `${label} can only contain letters, spaces, hyphens, apostrophes and full stops.`);

export const nin = z
  .string()
  .trim()
  .regex(/^(\d{11})?$/, "NIN must be exactly 11 digits.");

export const otp = z.string().regex(/^\d{6}$/, "Enter the 6-digit code.");

export const required = (label: string, max = 200) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be at most ${max} characters.`);

// ---------------------------------------------------------------- helpers

/**
 * Adds a "passwords do not match" error on `confirmField`.
 * Use with `.superRefine` on an object schema.
 */
export const matchPasswords =
  <K extends string, C extends string>(passwordField: K, confirmField: C) =>
  (values: Record<K | C, string>, ctx: z.RefinementCtx) => {
    if (values[confirmField] && values[passwordField] !== values[confirmField]) {
      ctx.addIssue({ code: "custom", path: [confirmField], message: "Passwords do not match." });
    }
  };

/** Runs a schema and returns the first message per field ({} when valid). */
export const fieldErrors = <T>(schema: z.ZodType<T>, values: unknown): Partial<Record<string, string>> => {
  const result = schema.safeParse(values);
  if (result.success) return {};
  const errors: Partial<Record<string, string>> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return errors;
};
