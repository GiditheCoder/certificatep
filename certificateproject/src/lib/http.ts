import axios, { type AxiosResponse } from "axios";
import { env } from "@/config/env";
import { getToken } from "@/lib/session";
import type { ApiResponse } from "@/types/api";

/** Error thrown by every API call: one shape for screens to handle. */
export class ApiError extends Error {
  readonly status: number | undefined;
  readonly data: unknown;

  constructor(message: string, status?: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }

  get isNetworkError(): boolean {
    return this.status === undefined;
  }

  /** Machine-readable `code` from the response body, e.g. "PASSWORD_CHANGE_REQUIRED". */
  get code(): string | undefined {
    const code = this.data && typeof this.data === "object" ? (this.data as Record<string, unknown>).code : undefined;
    return typeof code === "string" ? code : undefined;
  }
}

const messageFrom = (data: unknown): string | undefined => {
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    for (const key of ["message", "error"] as const) {
      if (typeof record[key] === "string" && record[key]) return record[key];
    }
  }
  return undefined;
};

export const toApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) return error;
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const message =
      messageFrom(error.response?.data) ??
      (status
        ? `Request failed (HTTP ${status}). Please try again.`
        : "Could not reach the server. Check your connection and try again.");
    return new ApiError(message, status, error.response?.data);
  }
  return new ApiError(error instanceof Error ? error.message : "Something went wrong.");
};

/** User-facing message for any error, with a fallback for unexpected ones. */
export const getErrorMessage = (error: unknown, fallback = "Something went wrong. Please try again."): string => {
  if (error instanceof ApiError) return error.message;
  if (axios.isAxiosError(error) || error instanceof Error) return toApiError(error).message || fallback;
  return fallback;
};

/** Pre-configured client for /api/v1. Adds the auth token and normalises errors. */
export const http = axios.create({
  baseURL: `${env.apiBaseUrl}/api/v1`,
  timeout: 30_000,
});

http.interceptors.request.use((config) => {
  const token = getToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let unauthorizedHandler: (() => void) | null = null;

/** Registers what happens when an authenticated request gets a 401 (session expired). */
export const setUnauthorizedHandler = (handler: () => void): (() => void) => {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null;
  };
};

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    // Only treat 401 as "session expired" when a token was sent: a failed login is also a 401.
    if (axios.isAxiosError(error) && error.response?.status === 401 && error.config?.headers?.Authorization) {
      unauthorizedHandler?.();
    }
    return Promise.reject(toApiError(error));
  }
);

/** Unwraps the `{ success, message, data }` envelope, throwing ApiError when success is false. */
export const unwrap = async <T>(request: Promise<AxiosResponse<ApiResponse<T>>>): Promise<T> => {
  const response = await request;
  if (!response.data?.success) {
    throw new ApiError(response.data?.message || "The request was not successful.", response.status, response.data);
  }
  return response.data.data;
};

/** Builds a multipart body, skipping empty values and non-File values for file fields. */
export const toFormData = (values: object, fileFields: readonly string[] = []): FormData => {
  const body = new FormData();
  Object.entries(values).forEach(([key, value]) => {
    if (value === null || value === undefined || value === "") return;
    if (fileFields.includes(key)) {
      if (value instanceof Blob) body.append(key, value);
      return;
    }
    body.append(key, value instanceof Blob ? value : String(value));
  });
  return body;
};
