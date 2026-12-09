import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Landmark,
  Loader2,
  XCircle,
} from "lucide-react";
import {
  useTransferConfirmation,
  type TransactionSource,
} from "@/api/transactions";
import CopyButton from "@/components/ui/CopyButton";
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
  /** Naira to transfer, when the backend returns it. */
  amount?: number | string;
}

/** Used when the backend doesn't return the amount: the standard fees. */
const DEFAULT_TRANSFER_AMOUNT = { verification: 2000, certificate: 7000 } as const;

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });

const toAmount = (value: number | string | undefined) => {
  const parsed = typeof value === "string" ? Number(value.replace(/[^\d.]/g, "")) : value;
  return parsed !== undefined && Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

interface BankTransferState {
  transferDetails?: TransferDetails;
  flow?: "certificate-verification";
}

const parseExpiry = (value: string | undefined): number | null => {
  if (!value?.trim()) return null;
  const normalized = value.trim().replace(/\s+/g, " ");
  const dateTime = normalized.match(
    /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/,
  );
  const timeOnly = normalized.match(/^(\d{2}):(\d{2}):(\d{2})$/);

  let expiry: Date;
  if (dateTime) {
    const [, y, mo, d, h, mi, s] = dateTime.map(Number);
    expiry = new Date(y!, mo! - 1, d, h, mi, s);
  } else if (timeOnly) {
    const [, h, mi, s] = timeOnly.map(Number);
    const now = new Date();
    expiry = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      h,
      mi,
      s,
    );
  } else {
    expiry = new Date(normalized);
  }
  return Number.isNaN(expiry.getTime()) ? null : expiry.getTime();
};

const secondsUntil = (timestamp: number | null) =>
  timestamp === null
    ? null
    : Math.max(0, Math.floor((timestamp - Date.now()) / 1000));

/**
 * Shows the temporary account to pay into. Once the applicant says they have paid, the page
 * keeps checking for the transfer (see useTransferConfirmation) until it is confirmed.
 */
const Banktransfer = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { transferDetails, flow } = (state as BankTransferState | null) ?? {};
  const isVerificationRequest = flow === "certificate-verification";
  const source: TransactionSource = isVerificationRequest
    ? "certificate"
    : "application";
  const sourceId = transferDetails?.sourceId ?? transferDetails?.applicationId;
  const amount =
    toAmount(transferDetails?.amount) ??
    (isVerificationRequest ? DEFAULT_TRANSFER_AMOUNT.verification : DEFAULT_TRANSFER_AMOUNT.certificate);

  const expiry = parseExpiry(transferDetails?.expiryDateTime);
  const [secondsLeft, setSecondsLeft] = useState(() => secondsUntil(expiry));
  const expired = secondsLeft === 0;

  useEffect(() => {
    if (expiry === null) return undefined;
    const timer = window.setInterval(
      () => setSecondsLeft(secondsUntil(expiry)),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [expiry]);

  const confirmation = useTransferConfirmation({
    sourceId,
    source,
    accountExpired: expired,
  });
  const paid = confirmation.phase === "completed";

  useEffect(() => {
    if (!paid) return;
    toast.success(
      isVerificationRequest
        ? "Transfer confirmed. Your verification code is on its way to your email."
        : "Transfer confirmed. Your application will now proceed to review.",
    );
  }, [paid, isVerificationRequest]);

  const handleIHavePaid = () => {
    if (!sourceId) {
      toast.error(
        "The payment reference is missing. Please return and try again.",
      );
      return;
    }
    if (!isAuthenticated()) {
      toast.error("Please log in to check the transaction for your account.");
      return;
    }
    confirmation.start();
  };

  if (!transferDetails?.accountName || !transferDetails.accountNumber) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <section className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-lg">
          <h1 className="mb-3 text-2xl font-bold text-gray-900">
            Bank transfer details unavailable
          </h1>
          <p className="mb-6 text-gray-600">
            Choose bank transfer as your payment method to generate an account.
          </p>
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
            {paid ? (
              <CheckCircle2 size={32} aria-hidden="true" />
            ) : (
              <Landmark size={32} aria-hidden="true" />
            )}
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
              <dt className="mb-1 text-gray-600">
                {isVerificationRequest
                  ? "Certificate reference"
                  : "Application reference"}
              </dt>
              <dd className="break-all font-semibold">
                {transferDetails.applicationId}
              </dd>
            </div>
          )}
          <div className="rounded-lg bg-white/70 p-3 ring-1 ring-inset ring-green-200">
            <dt className="mb-1 text-gray-600">
              {isVerificationRequest ? "Amount (verification code)" : "Amount (certificate)"}
            </dt>
            <dd className="flex items-center justify-center gap-2 sm:justify-start">
              <span className="text-2xl font-bold tracking-wide">{naira.format(amount)}</span>
              <CopyButton value={String(amount)} label="Amount" />
            </dd>
            <p className="mt-1 text-xs text-gray-500">Transfer this exact amount.</p>
          </div>
          <div>
            <dt className="mb-1 text-gray-600">Account name</dt>
            <dd className="break-words font-semibold">
              {transferDetails.accountName}
            </dd>
          </div>
          <div>
            <dt className="mb-1 text-gray-600">Account number</dt>
            <dd className="flex items-center justify-center gap-2 sm:justify-start">
              <span className="select-all text-2xl font-bold tracking-wide">
                {transferDetails.accountNumber}
              </span>
              <CopyButton
                value={transferDetails.accountNumber.replace(/\s+/g, "")}
                label="Account number"
              />
            </dd>
          </div>
          {transferDetails.expiryDateTime && (
            <div className="flex items-start justify-center gap-2 border-t border-green-200 pt-4 sm:justify-start">
              <Clock3
                size={18}
                className="mt-0.5 shrink-0 text-green-700"
                aria-hidden="true"
              />
              <div>
                <dt className="text-gray-600">Account expires</dt>
                <dd className="font-semibold">
                  {transferDetails.expiryDateTime}
                </dd>
              </div>
            </div>
          )}
          {secondsLeft !== null && !paid && confirmation.phase !== "failed" && (
            <div className="border-t border-green-200 pt-4 text-center">
              <dt className="mb-1 text-gray-600">Time remaining</dt>
              <dd
                role="timer"
                aria-label={
                  expired
                    ? "Account expired"
                    : `${formatCountdown(secondsLeft)} remaining`
                }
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
            : confirmation.phase === "failed"
              ? "This payment was not successful."
              : expired
                ? "This temporary account has expired."
                : isVerificationRequest
                  ? "Your verification code will be sent to your email after your transfer is confirmed. Complete the transfer before the account expires."
                  : "Complete your transfer before the account expires, then tell us below."}
        </p>

        {confirmation.phase === "idle" && (
          <div className="mt-8">
            <h2 className="mb-4 text-center text-lg font-semibold text-gray-900">
              Have you made your transfer?
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleIHavePaid}
                className="w-full rounded-lg bg-green-700 px-5 py-3 font-semibold text-white transition-colors hover:bg-green-800"
              >
                Yes, I have
              </button>
              <button
                type="button"
                onClick={() =>
                  toast.info(
                    "Please complete the transfer using the account details above. You can confirm it after the transfer is made.",
                  )
                }
                className="w-full rounded-lg border border-green-700 px-5 py-3 font-semibold text-green-800 transition-colors hover:bg-green-50"
              >
                No, I haven’t
              </button>
            </div>
          </div>
        )}

        {confirmation.phase === "confirming" && (
          <div
            className="mt-8 rounded-xl border border-green-200 bg-green-50 p-5 text-center"
            role="status"
            aria-live="polite"
          >
            <Loader2
              className="mx-auto mb-3 h-7 w-7 animate-spin text-green-700"
              aria-hidden="true"
            />
            <p className="font-semibold text-green-900">
              Confirming your payment…
            </p>
            <p className="mt-1 text-sm text-green-800">
              This usually takes a minute or two. Keep this page open; it
              updates by itself.
            </p>
            {confirmation.checkFailed && (
              <p className="mt-2 text-xs text-amber-700">
                We couldn&apos;t reach the server just now. Trying again…
              </p>
            )}
          </div>
        )}

        {confirmation.phase === "waiting" && (
          <div
            className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-5 text-center"
            role="status"
          >
            <p className="font-semibold text-amber-900">
              We haven&apos;t received your transfer yet.
            </p>
            <p className="mt-1 text-sm text-amber-800">
              Bank transfers can take a few minutes. If you have sent it, check
              again shortly.
            </p>
            <button
              type="button"
              onClick={handleIHavePaid}
              className="mt-4 rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white transition-colors hover:bg-green-800"
            >
              Check again
            </button>
          </div>
        )}

        {confirmation.phase === "failed" && (
          <div
            className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5 text-center"
            role="alert"
          >
            <XCircle
              className="mx-auto mb-3 h-7 w-7 text-red-700"
              aria-hidden="true"
            />
            <p className="font-semibold text-red-900">
              Your payment could not be confirmed.
            </p>
            <p className="mt-1 text-sm text-red-800">
              If money left your account, contact support with your{" "}
              {isVerificationRequest ? "certificate" : "application"} reference.
              Otherwise, go back to your dashboard and try paying again.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() =>
            navigate(
              paid && !isVerificationRequest ? "/successful" : "/dashboard",
            )
          }
          className="mt-5 w-full rounded-lg bg-green-700 px-5 py-3 font-semibold text-white transition-colors hover:bg-green-800"
        >
          {paid && !isVerificationRequest ? "Continue" : "Go to Dashboard"}
        </button>
      </section>
    </main>
  );
};

export default Banktransfer;
