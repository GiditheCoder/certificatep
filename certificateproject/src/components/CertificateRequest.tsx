import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { ShieldCheck } from "lucide-react";
import { useRequestVerificationCode } from "@/api/certificates";
import { useUser } from "@/context/userContext";
import { getErrorMessage } from "@/lib/http";
import { email as emailRule } from "@/lib/validation";
import Toaster from "@/components/ui/Toaster";
import type { TransferAccount } from "@/types/api";

type Method = "online" | "transfer";

const METHODS: ReadonlyArray<{ value: Method; title: string; description: string }> = [
  { value: "online", title: "Online payment", description: "Continue to the secure online payment page." },
  { value: "transfer", title: "Bank transfer", description: "Generate a temporary account for your verification request." },
];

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
      const data = await requestCode.mutateAsync({ certificateId, email: checkedEmail.data, transfer: method === "transfer" });

      if (method === "transfer") {
        const raw = data.paymentData as (TransferAccount & { data?: TransferAccount }) | undefined;
        const account = raw?.data ?? raw;
        if (!account?.accountName || !account.accountNumber) {
          toast.error("The bank transfer account could not be created.");
          return;
        }
        navigate("/bank-transfer", {
          state: {
            flow: "certificate-verification",
            transferDetails: {
              sourceId: certificateId,
              applicationId: (data.applicationId as string | undefined) ?? (data.certificateId as string | undefined) ?? certificateId,
              accountName: account.accountName,
              accountNumber: account.accountNumber,
              expiryDateTime: account.expiryDateTime || account.expiryTime,
            },
          },
        });
        return;
      }

      if (typeof data.paymentLink === "string" && data.paymentLink) {
        toast.info("Redirecting to payment page...");
        setTimeout(() => window.location.assign(data.paymentLink as string), 1500);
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
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-6">
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-md w-full max-w-md text-center" noValidate>
        <h1 className="text-2xl font-bold flex items-center justify-center gap-2 mb-2 text-gray-800">
          <ShieldCheck className="text-[#11860F]" aria-hidden="true" />
          Request Verification Code
        </h1>
        <p className="text-gray-500 mb-4">Enter your email to receive a verification code for your certificate.</p>

        <fieldset className="mb-4 space-y-3 rounded-lg border border-gray-200 p-4 text-left">
          <legend className="px-1 text-sm font-semibold text-gray-800">Payment method</legend>
          {METHODS.map((option) => (
            <label key={option.value} className="flex cursor-pointer items-start gap-3">
              <input
                type="radio"
                name="paymentMethod"
                value={option.value}
                checked={method === option.value}
                onChange={() => setMethod(option.value)}
                disabled={busy}
                className="mt-1 accent-green-700"
              />
              <span>
                <span className="block text-sm font-medium text-gray-800">{option.title}</span>
                <span className="block text-xs text-gray-500">{option.description}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <label htmlFor="email" className="sr-only">
          Email to send the code to
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          className="w-full border border-gray-300 rounded-md px-3 py-2 mb-3 font-semibold"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Enter email"
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full bg-[#11860F] text-white py-3 rounded font-semibold hover:bg-green-700 transition disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {busy
            ? method === "transfer"
              ? "Creating account..."
              : "Sending..."
            : method === "transfer"
              ? "Continue with Bank Transfer"
              : "Send Verification Code"}
        </button>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-4 text-gray-500 hover:text-[#11860F] text-sm font-medium"
        >
          ← Go Back
        </button>
      </form>
      <Toaster />
    </div>
  );
};

export default CertificateRequest;
