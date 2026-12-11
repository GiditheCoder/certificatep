import type { TransactionSource } from "@/api/transactions";

/**
 * The online payment in progress. Flutterwave's redirect only carries status, tx_ref and
 * transaction_id, so this remembers what was being paid for, to check it on return.
 */
export interface PendingPayment {
  source: TransactionSource;
  sourceId: string;
  txRef?: string;
  startedAt: number;
}

const KEY = "pendingPayment";
/** Older entries are ignored: the user didn't come back from that payment. */
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export const rememberPayment = (payment: Omit<PendingPayment, "startedAt">) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...payment, startedAt: Date.now() }));
  } catch {
    // Storage unavailable (private mode): the result page falls back to a general message.
  }
};

/** The remembered payment, if recent and (when both are known) for this tx_ref. */
export const readPayment = (txRef: string | null): PendingPayment | null => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as PendingPayment | null;
    if (!saved?.sourceId || Date.now() - saved.startedAt > MAX_AGE_MS) return null;
    if (txRef && saved.txRef && saved.txRef !== txRef) return null;
    return saved;
  } catch {
    return null;
  }
};

export const forgetPayment = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
};
