import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { CreditCard, /* Landmark, */ Loader2, X } from "lucide-react";
import { usePayForApplication } from "@/api/applications";
import { getErrorMessage } from "@/lib/http";
import { rememberPayment } from "@/lib/pendingPayment";
import type { PaymentMethod } from "@/types/api";

const OPTIONS: ReadonlyArray<{ value: PaymentMethod; title: string; description: string; icon: ReactNode }> = [
  {
    value: "ONLINE",
    title: "Online payment",
    description: "Pay by card, USSD or bank on the secure Flutterwave page.",
    icon: <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-green-700" aria-hidden="true" />,
  },
  // Bank transfer is switched off for now; only online payment (Flutterwave) is offered.
  // To bring it back, uncomment this option and Landmark in the lucide-react import.
  // {
  //   value: "TRANSFER",
  //   title: "Bank transfer",
  //   description: "Get a temporary account number to transfer the fee into.",
  //   icon: <Landmark className="mt-0.5 h-5 w-5 shrink-0 text-green-700" aria-hidden="true" />,
  // },
];

interface PaymentMethodModalProps {
  applicationId: string;
  open: boolean;
  onClose: () => void;
}

/**
 * Step 3: choose how to pay for a saved application, then go to Flutterwave
 * (ONLINE) or the bank-transfer details page (TRANSFER).
 */
const PaymentMethodModal = ({ applicationId, open, onClose }: PaymentMethodModalProps) => {
  const navigate = useNavigate();
  const pay = usePayForApplication();
  const [method, setMethod] = useState<PaymentMethod>("ONLINE");
  // Stays true after success while the page navigates away.
  const [leaving, setLeaving] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const busy = pay.isPending || leaving;

  useEffect(() => {
    if (!open) return undefined;
    dialogRef.current?.querySelector<HTMLInputElement>("input:checked")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  const handleContinue = async () => {
    try {
      const result = await pay.mutateAsync({ id: applicationId, paymentMethod: method });
      setLeaving(true);

      if (result.paymentMethod === "TRANSFER") {
        const account = result.paymentData;
        if (!account?.accountNumber || !account?.accountName) {
          throw new Error("Bank transfer details were not returned. Please try again.");
        }
        navigate("/bank-transfer", {
          state: {
            transferDetails: {
              sourceId: applicationId,
              applicationId: result.applicationId ?? applicationId,
              accountNumber: account.accountNumber,
              accountName: account.accountName,
              bankName: account.bankName,
              expiryDateTime: account.expiryDateTime || account.expiryTime,
              amount: result.amount ?? account.amount,
            },
          },
        });
        return;
      }

      if (!result.paymentLink) throw new Error("The payment link was not returned. Please try again.");
      rememberPayment({ source: "application", sourceId: applicationId, txRef: result.txRef });
      toast.success("Redirecting you to the payment page...");
      window.location.assign(result.paymentLink);
    } catch (error) {
      setLeaving(false);
      toast.error(getErrorMessage(error, "Could not start payment. Check your connection and try again."));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-method-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="mb-1 flex items-start justify-between gap-4">
          <h2 id="payment-method-title" className="text-lg font-bold text-gray-900">
            Choose a payment method
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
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
                disabled={busy}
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
          disabled={busy}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-green-700 py-3 font-semibold text-white transition-colors hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-green-500"
        >
          {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
          {busy ? "Please wait..." : "Continue to payment"}
        </button>
        <p className="mt-3 text-center text-xs text-gray-500">You can also finish payment later from your dashboard.</p>
      </div>
    </div>
  );
};

export default PaymentMethodModal;
