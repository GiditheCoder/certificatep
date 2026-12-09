import { useQuery } from "@tanstack/react-query";
import { http, unwrap } from "@/lib/http";
import { queryKeys } from "./queryKeys";

export type TransactionSource = "application" | "certificate";

/** UNCONFIRMED: no example response in the collection. */
export interface PartnerTransaction {
  status?: string;
  transactionStatus?: string;
  paymentStatus?: string;
  [key: string]: unknown;
}

const COMPLETED = ["completed", "successful", "success", "paid"];

export const isTransactionComplete = (transaction: PartnerTransaction | undefined): boolean =>
  COMPLETED.includes(
    String(transaction?.status ?? transaction?.transactionStatus ?? transaction?.paymentStatus ?? "").toLowerCase()
  );

export const partnerApi = {
  /** GET /partner/transaction/:sourceId?source=application|certificate */
  transaction: (sourceId: string, source: TransactionSource) =>
    unwrap<PartnerTransaction>(http.get(`/partner/transaction/${encodeURIComponent(sourceId)}`, { params: { source } })),
};

/**
 * Polls the bank-transfer status every `intervalMs` until it is complete.
 * Pass `enabled: false` to stop polling (e.g. when the account has expired).
 */
export const usePartnerTransaction = (
  sourceId: string | undefined,
  source: TransactionSource,
  { enabled = true, intervalMs = 10_000 }: { enabled?: boolean; intervalMs?: number } = {}
) =>
  useQuery({
    queryKey: queryKeys.partner.transaction(sourceId ?? "", source),
    queryFn: () => partnerApi.transaction(sourceId!, source),
    enabled: enabled && Boolean(sourceId),
    refetchInterval: (query) => (isTransactionComplete(query.state.data) ? false : intervalMs),
  });
