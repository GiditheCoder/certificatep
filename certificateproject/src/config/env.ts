/**
 * Typed, validated access to build-time environment variables.
 * Fails fast at startup instead of sending requests to "undefined/api/v1/...".
 */
const required = (name: keyof ImportMetaEnv): string => {
  const value = import.meta.env[name];
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env locally, or set it in the Vercel project settings.`
    );
  }
  return value.trim().replace(/\/+$/, "");
};

export const env = {
  apiBaseUrl: required("VITE_API_BASE_URL"),
} as const;

/** Backend origin. Legacy screens build URLs from this; new code should use `http` from lib/http. */
export const API_BASE_URL = env.apiBaseUrl;
