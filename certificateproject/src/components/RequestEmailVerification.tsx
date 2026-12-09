import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useRequestEmailVerification, useResendOtp } from "@/api/auth";
import { useUser } from "@/context/userContext";
import { getErrorMessage } from "@/lib/http";
import { maskEmail } from "@/lib/maskEmail";
import VerifyEmailCodeForm from "@/components/auth/VerifyEmailCodeForm";
import Toaster from "@/components/ui/Toaster";

/** For signed-in applicants whose email is not verified yet: send a code, then enter it. */
const RequestEmailVerification = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useUser();
  const requestVerification = useRequestEmailVerification();
  const resendOtp = useResendOtp();
  const [step, setStep] = useState<"request" | "verify">("request");
  const email = user?.email ?? "";

  const handleRequest = async (event: FormEvent) => {
    event.preventDefault();
    if (!email) {
      toast.warn("We could not find your email. Please sign in again.");
      return;
    }
    try {
      await requestVerification.mutateAsync({ email });
      toast.success("Verification code sent!");
      setStep("verify");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to send verification code."));
    }
  };

  const handleResend = async () => {
    try {
      await resendOtp.mutateAsync({ email });
      toast.success("A new OTP has been sent!");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to resend OTP."));
      throw error; // keep the expired state so the user can retry
    }
  };

  const handleVerified = () => {
    if (user) updateUser({ ...user, state: "verified" } as typeof user);
    setTimeout(() => navigate("/dashboard"), 1500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white w-full max-w-md rounded-lg shadow-md p-8 text-center">
        {step === "request" ? (
          <>
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Request Email Verification</h2>
            <form onSubmit={handleRequest} className="space-y-6">
              <p className="w-full p-3 border font-bold border-gray-300 rounded-md bg-gray-100 text-gray-700">
                {email ? maskEmail(email) : "Loading user email..."}
              </p>
              <button
                type="submit"
                disabled={requestVerification.isPending}
                className="w-full bg-[#11860F] text-white font-semibold py-3 rounded-md hover:bg-[#0b5b0a] transition-colors disabled:opacity-60"
              >
                {requestVerification.isPending ? "Sending..." : "Send Verification Code"}
              </button>
            </form>
          </>
        ) : (
          <>
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Verify Your Email</h2>
            <p className="text-sm font-medium text-gray-500 mb-6">
              An OTP has been sent to <strong>{maskEmail(email)}</strong> (valid for 10 minutes)
            </p>
            <VerifyEmailCodeForm email={email} onVerified={handleVerified} onResend={handleResend} />
          </>
        )}
      </div>
      <Toaster />
    </div>
  );
};

export default RequestEmailVerification;
