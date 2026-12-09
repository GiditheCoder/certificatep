import type { ApplicationFilters } from "@/types/api";

/**
 * Single source of truth for React Query cache keys.
 * Invalidate a whole area with its root key, e.g. `queryKeys.applications.all`.
 */
export const queryKeys = {
  applications: {
    all: ["applications"] as const,
    mine: () => [...queryKeys.applications.all, "mine"] as const,
    detail: (id: string) => [...queryKeys.applications.all, "detail", id] as const,
  },
  admin: {
    all: ["admin"] as const,
    applicationsByStatus: (status: string) => [...queryKeys.admin.all, "applications", status] as const,
    applications: (filters: ApplicationFilters) => [...queryKeys.admin.all, "applications", "filtered", filters] as const,
    application: (id: string) => [...queryKeys.admin.all, "application", id] as const,
    summary: (params: { state?: string; lga?: string }) => [...queryKeys.admin.all, "summary", params] as const,
    auditLogs: (params: Record<string, string | number | undefined>) => [...queryKeys.admin.all, "audit-logs", params] as const,
  },
  certificates: {
    all: ["certificates"] as const,
    mine: () => [...queryKeys.certificates.all, "mine"] as const,
    byApplication: (applicationId: string) => [...queryKeys.certificates.all, "by-application", applicationId] as const,
    detail: (id: string) => [...queryKeys.certificates.all, "detail", id] as const,
    adminList: () => [...queryKeys.certificates.all, "admin"] as const,
    adminDetail: (id: string) => [...queryKeys.certificates.all, "admin", id] as const,
    verifyCode: (code: string) => [...queryKeys.certificates.all, "verify-code", code] as const,
    verifyHash: (hash: string) => [...queryKeys.certificates.all, "verify-hash", hash] as const,
  },
  settings: {
    fees: ["settings", "fees"] as const,
    lgaLogo: (lga: string) => ["settings", "lga-logo", lga] as const,
  },
  signatory: {
    byLga: (lga: string) => ["signatory", lga] as const,
  },
  locations: {
    states: ["locations", "states"] as const,
    lgas: (state: string) => ["locations", "lgas", state] as const,
  },
  partner: {
    transaction: (sourceId: string, source: string) => ["partner", "transaction", source, sourceId] as const,
  },
} as const;
