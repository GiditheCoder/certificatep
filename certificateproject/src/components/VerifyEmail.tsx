import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Loader2 } from "lucide-react";
import { useLogin, useResendOtp } from "@/api/auth";
import { useUser } from "@/context/userContext";
import { getErrorMessage } from "@/lib/http";
import { maskEmail } from "@/lib/maskEmail";
import { takePendingSignup } from "@/lib/pendingSignup";
import VerifyEmailCodeForm from "@/components/auth/VerifyEmailCodeForm";
import Toaster from "@/components/ui/Toaster";

/**
 * Shown right after sign-up: enter the code emailed to the new account.
 * Once it is accepted the user is signed in and taken to the dashboard; if the
 * sign-up details are gone (e.g. the page was refreshed), they go to the login
 * page with their email filled in.
 */
const VerifyEmail = () => {
  const navigate = useNavigate();
  const email = (useLocation().state as { email?: string } | null)?.email ?? "";
  const { updateUser } = useUser();
  const login = useLogin();
  const resendOtp = useResendOtp();
  const [signingIn, setSigningIn] = useState(false);

  const goToLogin = () => navigate("/login", { replace: true, state: { email, verified: true } });

  const handleVerified = async () => {
    const credentials = takePendingSignup(email);
    if (!credentials) {
      goToLogin();
      return;
    }
    setSigningIn(true);
    try {
      const result = await login.mutateAsync(credentials);
      updateUser(result.userObj);
      toast.success("Welcome! Your account is ready.");
      navigate("/dashboard", { replace: true });
    } catch {
      // Verification worked; only the automatic sign-in failed.
      goToLogin();
    }
  };

  const handleResend = async () => {
    try {
      await resendOtp.mutateAsync({ email });
      toast.success("A new code has been sent to your email.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to resend the code."));
      throw error; // keep the expired state so the user can retry
    }
  };

  if (!email) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white w-full max-w-md rounded-lg shadow-md p-8 text-center">
          <h1 className="text-lg font-semibold text-gray-800 mb-2">Verify Your Email</h1>
          <p className="text-sm text-gray-500 mb-6">
            Sign in to your account and we’ll help you verify your email from the dashboard.
          </p>
          <Link to="/login" className="inline-block w-full bg-[#11860F] text-white font-semibold py-3 rounded-md hover:bg-[#0b5b0a]">
            Go to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white w-full max-w-md rounded-lg shadow-md p-8 text-center">
        <h1 className="text-lg font-semibold text-gray-800 mb-2">Verify Your Email</h1>
        <p className="text-sm text-gray-500 mb-6">
          We sent a 6-digit code to <strong>{maskEmail(email)}</strong>. It is valid for 10 minutes.
        </p>
        {signingIn ? (
          <p className="flex items-center justify-center gap-2 py-6 text-sm font-medium text-gray-700" role="status">
            <Loader2 className="h-5 w-5 animate-spin text-green-700" aria-hidden="true" />
            Email verified. Signing you in...
          </p>
        ) : (
          <VerifyEmailCodeForm email={email} onVerified={handleVerified} onResend={handleResend} />
        )}
      </div>
      <Toaster />
    </div>
  );
};

export default VerifyEmail;
