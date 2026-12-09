import { useMutation } from "@tanstack/react-query";
import { http, toApiError } from "@/lib/http";

export type TransactionSource = "application" | "certificate";

/** UNCONFIRMED: no example response in the collection. */
export interface PartnerTransaction {
  status?: string;
  transactionStatus?: string;
  paymentStatus?: string;
  [key: string]: unknown;
}

export interface TransactionCheck {
  complete: boolean;
  message: string;
}

const COMPLETED = ["completed", "successful", "success", "paid"];
const NOT_COMPLETED = /(transaction|payment)\s+not\s+completed/i;

export const isTransactionComplete = (transaction: PartnerTransaction | undefined): boolean =>
  COMPLETED.includes(
    String(transaction?.status ?? transaction?.transactionStatus ?? transaction?.paymentStatus ?? "").toLowerCase()
  );

export const partnerApi = {
  /**
   * POST /partner/transaction/:sourceId asks the bank-transfer partner whether the money arrived.
   * The live API only accepts POST here (GET is 404). "Not completed" comes back as an error
   * response, so it is turned into `complete: false` rather than thrown.
   */
  checkTransaction: async ({ sourceId, source }: { sourceId: string; source: TransactionSource }): Promise<TransactionCheck> => {
    try {
      const response = await http.post<{ message?: string; data?: PartnerTransaction }>(
        `/partner/transaction/${encodeURIComponent(sourceId)}`,
        {},
        { params: { source } }
      );
      const message = response.data?.message ?? "";
      const transaction = response.data?.data ?? (response.data as PartnerTransaction);
      const complete =
        isTransactionComplete(transaction) || /transaction\s+completed|payment\s+successful/i.test(message);
      return { complete, message };
    } catch (error) {
      const apiError = toApiError(error);
      if (NOT_COMPLETED.test(apiError.message)) return { complete: false, message: apiError.message };
      throw error;
    }
  },
};


/** Checks a bank transfer when the applicant says they have paid. */
export const useCheckPartnerTransaction = () => useMutation({ mutationFn: partnerApi.checkTransaction });
