import { useLocation, useNavigate } from "react-router-dom";
import VerifyEmailCodeForm from "@/components/auth/VerifyEmailCodeForm";
import Toaster from "@/components/ui/Toaster";

/** Shown right after sign-up: enter the code emailed to the new account. */
const VerifyEmail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const email = (location.state as { email?: string } | null)?.email ?? "";

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white w-full max-w-md rounded-lg shadow-md p-8 text-center">
        <h2 className="text-lg font-semibold text-gray-800 mb-2">Verify Your Email</h2>
        <p className="text-sm text-gray-500 mb-6">
          An OTP has been sent to <strong>{email}</strong> (valid for 10 minutes)
        </p>
        <VerifyEmailCodeForm email={email} onVerified={() => setTimeout(() => navigate("/login"), 1000)} />
      </div>
      <Toaster />
    </div>
  );
};

export default VerifyEmail;
