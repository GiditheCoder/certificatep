import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { http, toApiError } from "@/lib/http";

export type TransactionSource = "application" | "certificate";
export type TransferStatus = "pending" | "completed" | "expired";

/** What the partner endpoint may return. `status` is the shape requested from the backend. */
interface PartnerTransaction {
  status?: string;
  transactionStatus?: string;
  paymentStatus?: string;
}

export interface TransferCheck {
  status: TransferStatus;
  message: string;
}

/** Interim polling limits: check every 10 s after the applicant taps "I've paid", for up to 3 minutes. */
export const TRANSFER_POLL_INTERVAL_MS = 10_000;
export const TRANSFER_POLL_LIMIT_MS = 3 * 60_000;

const COMPLETED = ["completed", "successful", "success", "paid"];
const NOT_COMPLETED = /(transaction|payment)\s+not\s+completed/i;

const toStatus = (transaction: PartnerTransaction | undefined, message: string): TransferStatus => {
  const raw = String(transaction?.status ?? transaction?.transactionStatus ?? transaction?.paymentStatus ?? "").toLowerCase();
  if (COMPLETED.includes(raw) || /transaction\s+completed|payment\s+successful/i.test(message)) return "completed";
  if (raw === "expired") return "expired";
  return "pending";
};

export const partnerApi = {
  /**
   * POST /partner/transaction/:sourceId: asks the bank-transfer partner whether the money arrived
   * (the live API has no GET on this route). Accepts both the requested shape, 200 with
   * `{ status: "pending" | "completed" | "expired" }`, and today's behaviour, where "not completed"
   * comes back as an error response.
   */
  checkTransfer: async ({ sourceId, source }: { sourceId: string; source: TransactionSource }): Promise<TransferCheck> => {
    try {
      const response = await http.post<{ message?: string; data?: PartnerTransaction }>(
        `/partner/transaction/${encodeURIComponent(sourceId)}`,
        {},
        { params: { source } }
      );
      const message = response.data?.message ?? "";
      return { status: toStatus(response.data?.data ?? (response.data as PartnerTransaction), message), message };
    } catch (error) {
      const apiError = toApiError(error);
      if (NOT_COMPLETED.test(apiError.message)) return { status: "pending", message: apiError.message };
      throw error;
    }
  },
};

export type TransferPhase = "idle" | "confirming" | "waiting" | "completed" | "expired";

/**
 * Paystack-style confirmation: nothing is checked until `start()` (the "I've paid" tap). Then the
 * transfer is checked right away and every 10 s until it completes or expires, the 3-minute limit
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
  const [run, setRun] = useState<{ sourceId: string; startedAt: number; timedOut: boolean } | null>(null);
  const active = run !== null && run.sourceId === sourceId ? run : null;
  const startedAt = active?.startedAt ?? null;
  const timedOut = active?.timedOut ?? false;

  const query = useQuery({
    queryKey: ["partner", "transfer", source, sourceId, startedAt],
    queryFn: () => partnerApi.checkTransfer({ sourceId: sourceId!, source }),
    enabled: startedAt !== null && Boolean(sourceId) && !accountExpired && !timedOut,
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: true,
    // Applicants often switch to their banking app; keep checking (the 3-minute cap bounds it).
    refetchIntervalInBackground: true,
    refetchInterval: (current) => {
      const status = current.state.data?.status;
      if (status === "completed" || status === "expired") return false;
      return TRANSFER_POLL_INTERVAL_MS;
    },
  });

  useEffect(() => {
    if (startedAt === null) return undefined;
    const timer = window.setTimeout(
      () => setRun((current) => (current && current.startedAt === startedAt ? { ...current, timedOut: true } : current)),
      TRANSFER_POLL_LIMIT_MS
    );
    return () => window.clearTimeout(timer);
  }, [startedAt]);

  const status = query.data?.status;
  const phase: TransferPhase =
    status === "completed"
      ? "completed"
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
