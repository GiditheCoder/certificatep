import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { ArrowLeft, CheckCircle2, Clock3, Landmark, Loader2 } from "lucide-react";
import { useCheckPartnerTransaction, type TransactionSource } from "@/api/partner";
import { getErrorMessage } from "@/lib/http";
import { formatCountdown } from "@/hooks/useCountdown";
import { isAuthenticated } from "@/lib/session";

export interface TransferDetails {
  /** Application or certificate id the transfer pays for. */
  sourceId?: string;
  applicationId?: string;
  accountNumber: string;
  accountName: string;
  /** "YYYY-MM-DD HH:mm:ss", "HH:mm:ss" (today) or any Date-parsable string. */
  expiryDateTime?: string;
}

interface BankTransferState {
  transferDetails?: TransferDetails;
  flow?: "certificate-verification";
}

const parseExpiry = (value: string | undefined): number | null => {
  if (!value?.trim()) return null;
  const normalized = value.trim().replace(/\s+/g, " ");
  const dateTime = normalized.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/);
  const timeOnly = normalized.match(/^(\d{2}):(\d{2}):(\d{2})$/);

  let expiry: Date;
  if (dateTime) {
    const [, y, mo, d, h, mi, s] = dateTime.map(Number);
    expiry = new Date(y!, mo! - 1, d, h, mi, s);
  } else if (timeOnly) {
    const [, h, mi, s] = timeOnly.map(Number);
    const now = new Date();
    expiry = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, mi, s);
  } else {
    expiry = new Date(normalized);
  }
  return Number.isNaN(expiry.getTime()) ? null : expiry.getTime();
};

const secondsUntil = (timestamp: number | null) =>
  timestamp === null ? null : Math.max(0, Math.floor((timestamp - Date.now()) / 1000));

/**
 * Shows the temporary account to pay into. When the applicant says they have paid,
 * POST /partner/transaction/:sourceId checks whether the transfer arrived.
 */
const Banktransfer = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { transferDetails, flow } = (state as BankTransferState | null) ?? {};
  const isVerificationRequest = flow === "certificate-verification";
  const source: TransactionSource = isVerificationRequest ? "certificate" : "application";
  const sourceId = transferDetails?.sourceId ?? transferDetails?.applicationId;

  const expiry = parseExpiry(transferDetails?.expiryDateTime);
  const [secondsLeft, setSecondsLeft] = useState(() => secondsUntil(expiry));
  const expired = secondsLeft === 0;

  useEffect(() => {
    if (expiry === null) return undefined;
    const timer = window.setInterval(() => setSecondsLeft(secondsUntil(expiry)), 1000);
    return () => window.clearInterval(timer);
  }, [expiry]);

  const transaction = useCheckPartnerTransaction();
  const paid = transaction.data?.complete === true;

  const handleCheckNow = async () => {
    if (!sourceId) {
      toast.error("The payment reference is missing. Please return and try again.");
      return;
    }
    if (!isAuthenticated()) {
      toast.error("Please log in to check the transaction for your account.");
      return;
    }
    try {
      const result = await transaction.mutateAsync({ sourceId, source });
      if (result.complete) {
        toast.success(
          isVerificationRequest
            ? "Transfer confirmed. Your verification code is on its way to your email."
            : "Transfer confirmed. Your application will now proceed to review."
        );
      } else {
        toast.error("Transfer not complete yet. It can take a few minutes, so try again shortly.");
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "We couldn't check your payment status. Please try again."));
    }
  };

  if (!transferDetails?.accountName || !transferDetails.accountNumber) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <section className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-lg">
          <h1 className="mb-3 text-2xl font-bold text-gray-900">Bank transfer details unavailable</h1>
          <p className="mb-6 text-gray-600">Choose bank transfer as your payment method to generate an account.</p>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg bg-green-700 px-5 py-3 font-semibold text-white transition-colors hover:bg-green-800"
          >
            <ArrowLeft size={18} />
            Go to dashboard
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <section className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-lg sm:p-10">
        <div className="mb-6 flex justify-center">
          <div className="rounded-full bg-green-100 p-4 text-green-700">
            {paid ? <CheckCircle2 size={32} aria-hidden="true" /> : <Landmark size={32} aria-hidden="true" />}
          </div>
        </div>
        <h1 className="mb-2 text-center text-2xl font-bold text-gray-900 sm:text-3xl">
          {paid ? "Transfer received" : "Complete your bank transfer"}
        </h1>
        <p className="mb-8 text-center text-gray-600">
          {isVerificationRequest
            ? "Transfer to the temporary account below to receive your verification code."
            : "Transfer to the temporary account below to complete your application."}
        </p>

        <dl className="space-y-5 rounded-xl border border-green-200 bg-green-50 p-5 text-center text-sm text-green-950 sm:p-6 sm:text-left">
          {transferDetails.applicationId && (
            <div>
              <dt className="mb-1 text-gray-600">{isVerificationRequest ? "Certificate reference" : "Application reference"}</dt>
              <dd className="break-all font-semibold">{transferDetails.applicationId}</dd>
            </div>
          )}
          <div>
            <dt className="mb-1 text-gray-600">Account name</dt>
            <dd className="break-words font-semibold">{transferDetails.accountName}</dd>
          </div>
          <div>
            <dt className="mb-1 text-gray-600">Account number</dt>
            <dd className="select-all text-2xl font-bold tracking-wide">{transferDetails.accountNumber}</dd>
          </div>
          {transferDetails.expiryDateTime && (
            <div className="flex items-start justify-center gap-2 border-t border-green-200 pt-4 sm:justify-start">
              <Clock3 size={18} className="mt-0.5 shrink-0 text-green-700" aria-hidden="true" />
              <div>
                <dt className="text-gray-600">Account expires</dt>
                <dd className="font-semibold">{transferDetails.expiryDateTime}</dd>
              </div>
            </div>
          )}
          {secondsLeft !== null && !paid && (
            <div className="border-t border-green-200 pt-4 text-center">
              <dt className="mb-1 text-gray-600">Time remaining</dt>
              <dd
                role="timer"
                aria-label={expired ? "Account expired" : `${formatCountdown(secondsLeft)} remaining`}
                className={`font-mono text-3xl font-bold ${expired ? "text-red-700" : "text-green-800"}`}
              >
                {expired ? "Expired" : formatCountdown(secondsLeft)}
              </dd>
            </div>
          )}
        </dl>

        <p className="mt-5 text-center text-sm text-gray-600" role="status">
          {paid
            ? "Payment confirmed."
            : expired
              ? "This temporary account has expired."
              : isVerificationRequest
                ? "Your verification code will be sent to your email after your transfer is confirmed. Complete the transfer before the account expires."
                : "Complete your transfer before the account expires, then confirm it below."}
        </p>

        {!paid && !expired && (
          <div className="mt-8">
            <h2 className="mb-4 text-center text-lg font-semibold text-gray-900">Have you made your transfer?</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleCheckNow}
                disabled={transaction.isPending}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-green-700 px-5 py-3 font-semibold text-white transition-colors hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {transaction.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {transaction.isPending ? "Checking payment..." : "Yes, I have"}
              </button>
              <button
                type="button"
                onClick={() =>
                  toast.info(
                    "Please complete the transfer using the account details above. You can confirm it after the transfer is made."
                  )
                }
                className="w-full rounded-lg border border-green-700 px-5 py-3 font-semibold text-green-800 transition-colors hover:bg-green-50"
              >
                No, I haven’t
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => navigate(paid && !isVerificationRequest ? "/successful" : "/dashboard")}
          className="mt-5 w-full rounded-lg bg-green-700 px-5 py-3 font-semibold text-white transition-colors hover:bg-green-800"
        >
          {paid && !isVerificationRequest ? "Continue" : "Go to Dashboard"}
        </button>
      </section>
    </main>
  );
};

export default Banktransfer;
