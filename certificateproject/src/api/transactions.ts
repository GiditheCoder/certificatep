import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/api/queryKeys";
import { http, toApiError, unwrap } from "@/lib/http";

export type TransactionSource = "application" | "certificate";
export type TransferStatus = "pending" | "completed" | "failed" | "expired";

/** `data` of GET /transaction/:sourceId. The backend returns status "pending" | "successful" | "failed". */
interface TransactionData {
  status?: string;
  transaction?: { status?: string };
}

export interface TransferCheck {
  status: TransferStatus;
}

/** Polling limits: check every 10 s after the applicant taps "I've paid", for up to 3 minutes. */
export const TRANSFER_POLL_INTERVAL_MS = 10_000;
export const TRANSFER_POLL_LIMIT_MS = 3 * 60_000;

const toStatus = (raw: string | undefined): TransferStatus => {
  const value = (raw ?? "").toLowerCase();
  if (["successful", "success", "completed", "paid"].includes(value))
    return "completed";
  if (value === "failed") return "failed";
  if (value === "expired") return "expired";
  return "pending";
};

export const transactionsApi = {
  /**
   * GET /transaction/:sourceId?source=application|certificate. The source id is the application or
   * certificate id. Works for bank transfer and online payment; an unconfirmed payment is a 200
   * with status "pending". Until the transfer reaches the backend there is no transaction at all
   * (404 "Transaction not found"), which also just means "not confirmed yet".
   */
  check: async ({
    sourceId,
    source,
  }: {
    sourceId: string;
    source: TransactionSource;
  }): Promise<TransferCheck> => {
    try {
      const data = await unwrap<TransactionData | null>(
        http.get(`/transaction/${encodeURIComponent(sourceId)}`, {
          params: { source },
        }),
      );
      return { status: toStatus(data?.status ?? data?.transaction?.status) };
    } catch (error) {
      if (toApiError(error).status === 404) return { status: "pending" };
      throw error;
    }
  },
};

export type TransferPhase =
  "idle" | "confirming" | "waiting" | "completed" | "failed" | "expired";

/**
 * Paystack-style confirmation: nothing is checked until `start()` (the "I've paid" tap). Then the
 * transfer is checked right away and every 10 s until it completes, fails or expires, the 3-minute limit
 * is reached (`waiting`; `start()` again to retry), or the page is left.
 */
export const useTransferConfirmation = ({
  sourceId,
  source,
  accountExpired,
}: {
  sourceId: string | undefined;
  source: TransactionSource;
  accountExpired: boolean;
}) => {
  // Tied to the transfer it was started for, so a different transfer starts fresh.
  const [run, setRun] = useState<{
    sourceId: string;
    startedAt: number;
    timedOut: boolean;
  } | null>(null);
  const active = run !== null && run.sourceId === sourceId ? run : null;
  const startedAt = active?.startedAt ?? null;
  const timedOut = active?.timedOut ?? false;

  const query = useQuery({
    queryKey: ["transaction", source, sourceId, startedAt],
    queryFn: () => transactionsApi.check({ sourceId: sourceId!, source }),
    enabled:
      startedAt !== null && Boolean(sourceId) && !accountExpired && !timedOut,
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: true,
    // Applicants often switch to their banking app; keep checking (the 3-minute cap bounds it).
    refetchIntervalInBackground: true,
    refetchInterval: (current) => {
      const status = current.state.data?.status;
      if (status === "completed" || status === "failed" || status === "expired")
        return false;
      return TRANSFER_POLL_INTERVAL_MS;
    },
  });

  useEffect(() => {
    if (startedAt === null) return undefined;
    const timer = window.setTimeout(
      () =>
        setRun((current) =>
          current && current.startedAt === startedAt
            ? { ...current, timedOut: true }
            : current,
        ),
      TRANSFER_POLL_LIMIT_MS,
    );
    return () => window.clearTimeout(timer);
  }, [startedAt]);

  const status = query.data?.status;

  // A confirmed payment moves the application on (or completes the certificate request).
  const queryClient = useQueryClient();
  useEffect(() => {
    if (status !== "completed") return;
    void queryClient.invalidateQueries({
      queryKey: source === "application" ? queryKeys.applications.all : queryKeys.certificates.all,
    });
  }, [status, source, queryClient]);
  const phase: TransferPhase =
    status === "completed"
      ? "completed"
      : status === "failed"
        ? "failed"
        : status === "expired" || accountExpired
          ? "expired"
          : startedAt === null
            ? "idle"
            : timedOut
              ? "waiting"
              : "confirming";

  const start = () => {
    if (sourceId) setRun({ sourceId, startedAt: Date.now(), timedOut: false });
  };

  return {
    phase,
    start,
    /** The last check failed (network or server); polling keeps trying. */
    checkFailed: query.isError,
    error: query.error,
    lastCheckedAt: query.dataUpdatedAt || query.errorUpdatedAt || null,
  };
};
