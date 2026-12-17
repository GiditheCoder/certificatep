import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { /* Building2, */ CreditCard, Loader2, Mail } from "lucide-react";
import { useRequestVerificationCode } from "@/api/certificates";
import { useUser } from "@/context/userContext";
import { getErrorMessage } from "@/lib/http";
import { rememberPayment } from "@/lib/pendingPayment";
import { email as emailRule } from "@/lib/validation";
import type { TransferAccount } from "@/types/api";
import StaffLayout from "@/components/staff/StaffLayout";
import { BUTTON_PRIMARY, CARD, LABEL, INPUT } from "@/components/staff/styles";

type Method = "online" | "transfer";

const METHODS = [
  { value: "online", title: "Online payment", description: "Continue to the secure online payment page.", icon: CreditCard },
  // Bank transfer is switched off for now; only online payment (Flutterwave) is offered.
  // To bring it back, uncomment this option and Building2 in the lucide-react import.
  // { value: "transfer", title: "Bank transfer", description: "Generate a temporary account for your verification request.", icon: Building2 },
] as const satisfies ReadonlyArray<{ value: Method; title: string; description: string; icon: unknown }>;

/**
 * Pay for a one-time verification code for an approved certificate. The code is
 * emailed to the address given (e.g. an employer's), who then verifies the certificate.
 */
const CertificateRequest = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { user } = useUser();
  const certificateId = (state as { certificateId?: string } | null)?.certificateId;
  const requestCode = useRequestVerificationCode();
  const [email, setEmail] = useState(user?.email ?? "");
  const [method, setMethod] = useState<Method>("online");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!certificateId) {
      toast.error("Missing certificate ID — please go back and try again.");
      return;
    }
    const checkedEmail = emailRule.safeParse(email);
    if (!checkedEmail.success) {
      toast.error(checkedEmail.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }

    try {
      const data = await requestCode.mutateAsync({
        certificateId,
        email: checkedEmail.data,
        paymentMethod: method === "transfer" ? "TRANSFER" : "ONLINE",
      });

      if (method === "transfer") {
        const raw = data.paymentData;
        const account: TransferAccount | undefined = raw && "data" in raw && raw.data ? raw.data : (raw as TransferAccount | undefined);
        if (!account?.accountName || !account.accountNumber) {
          toast.error("The bank transfer account could not be created.");
          return;
        }
        navigate("/bank-transfer", {
          state: {
            flow: "certificate-verification",
            transferDetails: {
              sourceId: certificateId,
              applicationId: data.certificateId ?? certificateId,
              accountName: account.accountName,
              bankName: account.bankName,
              accountNumber: account.accountNumber,
              expiryDateTime: account.expiryDateTime || account.expiryTime,
              amount: data.amount ?? account.amount,
            },
          },
        });
        return;
      }

      if (data.paymentLink) {
        const link = data.paymentLink;
        rememberPayment({ source: "certificate", sourceId: certificateId, txRef: data.txRef });
        toast.info("Redirecting to payment page...");
        setTimeout(() => window.location.assign(link), 1500);
        return;
      }
      toast.success("Verification code has been sent to your email!");
    } catch (error) {
      const message = getErrorMessage(error, "Failed to request verification code.");
      if (message.toLowerCase().includes("already been generated")) {
        toast.info("You already have an active verification code. Please check your email.");
      } else {
        toast.error(message);
      }
    }
  };

  const busy = requestCode.isPending;

  return (
    <StaffLayout
      title="Request Verification Code"
      description="Enter your email to receive a verification code for your certificate."
      back={{ to: "/dashboard", label: "Back to dashboard" }}
      width="narrow"
    >
      <form onSubmit={handleSubmit} className={`${CARD} space-y-6 p-5 sm:p-8`} noValidate>
        <fieldset>
          <legend className={LABEL}>Payment method</legend>
          <div className="grid gap-3">
            {METHODS.map((option) => {
              const selected = method === option.value;
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                    selected ? "border-green-500 bg-green-50/70 ring-4 ring-green-500/10" : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={option.value}
                    checked={selected}
                    onChange={() => setMethod(option.value)}
                    disabled={busy}
                    className="sr-only"
                  />
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      selected ? "bg-green-600 text-white" : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    <option.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-gray-900">{option.title}</span>
                    <span className="mt-0.5 block text-xs text-gray-500">{option.description}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor="email" className={LABEL}>
            Email to send the code to
          </label>
          <span className="relative block">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <input
              id="email"
              type="email"
              autoComplete="email"
              className={`${INPUT} pl-10`}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter email"
            />
          </span>
        </div>

        <button type="submit" disabled={busy} className={`${BUTTON_PRIMARY} w-full py-3`}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {busy
            ? method === "transfer"
              ? "Creating account..."
              : "Sending..."
            : method === "transfer"
              ? "Continue with Bank Transfer"
              : "Send Verification Code"}
        </button>
      </form>
    </StaffLayout>
  );
};

export default CertificateRequest;
