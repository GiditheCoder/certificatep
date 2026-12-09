/**
 * Typed access to build-time environment variables.
 */

/** The live backend, used when VITE_API_BASE_URL isn't set (for example in Vercel). */
const DEFAULT_API_BASE_URL = "https://certapp-aae046f75d3f.herokuapp.com";

const withDefault = (name: keyof ImportMetaEnv, fallback: string): string => {
  const value = import.meta.env[name];
  const chosen = typeof value === "string" && value.trim() ? value : fallback;
  return chosen.trim().replace(/\/+$/, "");
};

export const env = {
  apiBaseUrl: withDefault("VITE_API_BASE_URL", DEFAULT_API_BASE_URL),
} as const;

/** Backend origin. Legacy screens build URLs from this; new code should use `http` from lib/http. */
export const API_BASE_URL = env.apiBaseUrl;
