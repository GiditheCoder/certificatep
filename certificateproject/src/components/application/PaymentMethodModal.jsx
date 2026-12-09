import React, { useEffect, useState } from "react";
import { CreditCard, Landmark, Loader2, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { usePayForApplication } from "@/api/applications";
import { getErrorMessage } from "@/lib/http";

const PAYMENT_METHODS = { ONLINE: "ONLINE", TRANSFER: "TRANSFER" };

const OPTIONS = [
  {
    value: PAYMENT_METHODS.ONLINE,
    title: "Online payment",
    description: "Pay by card, USSD or bank on the secure Flutterwave page.",
    icon: <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-green-700" aria-hidden="true" />,
  },
  {
    value: PAYMENT_METHODS.TRANSFER,
    title: "Bank transfer",
    description: "Get a temporary account number to transfer the fee into.",
    icon: <Landmark className="mt-0.5 h-5 w-5 shrink-0 text-green-700" aria-hidden="true" />,
  },
];

/**
 * Asks how the applicant wants to pay for an application the backend has already
 * created, then calls POST /application/:id/payment and routes to the result:
 * Flutterwave checkout (ONLINE) or the bank-transfer details page (TRANSFER).
 *
 * `onPaymentStarted` runs right before leaving the page (e.g. to clear the draft).
 */
const PaymentMethodModal = ({ applicationId, open, onClose, onPaymentStarted }) => {
  const navigate = useNavigate();
  const [method, setMethod] = useState(PAYMENT_METHODS.ONLINE);
  const payForApplication = usePayForApplication();
  // Stays true after success too, while the page navigates away.
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape" && !submitting) onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleContinue = async () => {
    setSubmitting(true);
    try {
      const data = await payForApplication.mutateAsync({ id: applicationId, paymentMethod: method });

      if (data?.paymentMethod === PAYMENT_METHODS.TRANSFER || method === PAYMENT_METHODS.TRANSFER) {
        const account = data?.paymentData?.data ?? data?.paymentData;
        if (!account?.accountNumber || !account?.accountName) {
          throw new Error("Bank transfer details were not returned. Please try again.");
        }
        await onPaymentStarted?.(data);
        navigate("/bank-transfer", {
          state: {
            transferDetails: {
              sourceId: applicationId,
              applicationId: data.applicationId ?? applicationId,
              accountNumber: account.accountNumber,
              accountName: account.accountName,
              expiryDateTime: account.expiryDateTime || account.expiryTime,
            },
          },
        });
        return;
      }

      if (!data?.paymentLink) {
        throw new Error("The payment link was not returned. Please try again.");
      }
      await onPaymentStarted?.(data);
      toast.success("Redirecting you to the payment page...");
      window.location.assign(data.paymentLink);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not start payment. Check your connection and try again."));
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-method-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-1 flex items-start justify-between gap-4">
          <h2 id="payment-method-title" className="text-lg font-bold text-gray-900">
            Choose a payment method
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-full p-1 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mb-5 text-sm text-gray-600">
          Your application has been saved. Pay the certificate fee to send it for approval.
        </p>

        <fieldset className="space-y-3">
          <legend className="sr-only">Payment method</legend>
          {OPTIONS.map(({ value, title, description, icon }) => (
            <label
              key={value}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                method === value ? "border-green-700 bg-green-50" : "border-gray-200 hover:bg-gray-50"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={value}
                checked={method === value}
                onChange={() => setMethod(value)}
                disabled={submitting}
                className="mt-1 accent-green-700"
              />
              {icon}
              <span>
                <span className="block text-sm font-semibold text-gray-900">{title}</span>
                <span className="block text-xs text-gray-600">{description}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <button
          type="button"
          onClick={handleContinue}
          disabled={submitting}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-green-700 py-3 font-semibold text-white transition-colors hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-green-500"
        >
          {submitting && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
          {submitting ? "Please wait..." : "Continue to payment"}
        </button>
        <p className="mt-3 text-center text-xs text-gray-500">
          You can also finish payment later from your dashboard.
        </p>
      </div>
    </div>
  );
};

export default PaymentMethodModal;
