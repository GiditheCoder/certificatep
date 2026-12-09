import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Bg from "../images/Bg.png";
import { AUDIENCE_ROUTES, useResendOtpFor, useResetPasswordFor, type Audience } from "@/components/auth/audience";
import { useCountdown } from "@/hooks/useCountdown";
import { getErrorMessage } from "@/lib/http";
import { maskEmail } from "@/lib/maskEmail";
import { isStrongPassword } from "@/lib/validation";
import OtpInput from "@/components/ui/OtpInput";
import { OTP_LENGTH, emptyOtp, focusFirstOtpBox } from "@/components/ui/otp";
import PasswordInput from "@/components/ui/PasswordInput";
import PasswordRules from "@/components/ui/PasswordRules";
import Toaster from "@/components/ui/Toaster";

const OTP_LIFETIME_SECONDS = 10 * 60;
const INVALID_OTP =
  /(?:invalid|incorrect|expired|wrong|not valid).{0,30}(?:otp|one.?time|verification code|code)|(?:otp|one.?time|verification code|code).{0,30}(?:invalid|incorrect|expired|wrong|not valid)/i;

interface ResetErrors {
  email?: string;
  otp?: string;
  newPassword?: string;
  confirmPassword?: string;
}

const passwordClass = (mismatch: boolean) =>
  `w-full px-4 py-4 border rounded-lg font-semibold text-black placeholder-gray-400 pr-12 focus:outline-none ${
    mismatch ? "border-red-500 focus:border-red-500" : "border-[#3c3c51] focus:border-green-600"
  }`;

const ResetPassword = ({ audience = "applicant" }: { audience?: Audience }) => {
  const routes = AUDIENCE_ROUTES[audience];
  const navigate = useNavigate();
  const location = useLocation();
  const email = (location.state as { email?: string } | null)?.email ?? "";
  const resetPassword = useResetPasswordFor(audience);
  const resendOtp = useResendOtpFor(audience);
  const countdown = useCountdown(OTP_LIFETIME_SECONDS);
  const otpRef = useRef<HTMLDivElement>(null);

  const [otp, setOtp] = useState(emptyOtp);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<ResetErrors>({});
  const [message, setMessage] = useState("");
  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  const handleOtpChange = (next: string[]) => {
    setOtp(next);
    setErrors((previous) => ({ ...previous, otp: "" }));
    setMessage("");
    toast.dismiss();
  };

  const handleResendOtp = async () => {
    if (!email) {
      setErrors({ email: "Please enter your email before requesting OTP." });
      return;
    }
    setMessage("");
    try {
      await resendOtp.mutateAsync({ email });
      setMessage("A new OTP has been sent to your email.");
      setOtp(emptyOtp());
      countdown.restart();
    } catch (error) {
      setMessage(getErrorMessage(error, "Failed to send OTP. Please try again later."));
    }
  };

  const rejectOtp = (text: string) => {
    setOtp(emptyOtp());
    focusFirstOtpBox(otpRef.current);
    setErrors((previous) => ({ ...previous, otp: text }));
    toast.error(text, { autoClose: 4000 });
  };

  const handleResetPassword = async () => {
    const code = otp.join("");
    const nextErrors: ResetErrors = {};
    if (!email) nextErrors.email = "Email is required.";
    if (code.length < OTP_LENGTH) nextErrors.otp = "OTP code must be 6 digits.";
    if (!newPassword) nextErrors.newPassword = "New password is required.";
    else if (!isStrongPassword(newPassword))
      nextErrors.newPassword = "Use 8+ characters with a letter, a number and a special character, and no spaces.";
    if (!confirmPassword) nextErrors.confirmPassword = "Please confirm your password.";
    else if (newPassword !== confirmPassword) nextErrors.confirmPassword = "Passwords do not match.";

    setErrors(nextErrors);
    setMessage("");
    const firstError = Object.values(nextErrors)[0];
    if (firstError) {
      toast.error(firstError, { autoClose: 4000 });
      return;
    }

    try {
      await resetPassword.mutateAsync({ email, otp: code, password: newPassword, confirmPassword });
      setMessage("🎉 Password reset successful! Redirecting to login...");
      setErrors({});
      setOtp(emptyOtp());
      setNewPassword("");
      setConfirmPassword("");
      countdown.stop();
      setTimeout(() => navigate(routes.login), 1000);
    } catch (error) {
      const text = getErrorMessage(error, "Failed to reset password. Try again.");
      if (INVALID_OTP.test(text)) rejectOtp("Invalid OTP. Please check the code and try again.");
      else toast.error(text, { autoClose: 4000 });
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-cover bg-center px-4 sm:px-6"
      style={{ backgroundImage: `url(${Bg})` }}
    >
      <div className="w-full max-w-sm space-y-6">
        <h1 className="text-white text-2xl sm:text-3xl font-bold text-center mb-6">Set a New Password</h1>

        <div>
          <p className="w-full font-medium px-4 py-4 border rounded-lg text-black bg-gray-200" aria-label="Code sent to">
            {email ? (
              <>
                Code sent to <strong>{maskEmail(email)}</strong>
              </>
            ) : (
              "Start again from “Forgot password” to receive a code."
            )}
          </p>
          {errors.email && <p className="mt-1 text-sm font-medium text-red-600">{errors.email}</p>}
        </div>

        <div ref={otpRef}>
          <OtpInput
            value={otp}
            onChange={handleOtpChange}
            invalid={Boolean(errors.otp)}
            className="flex space-x-2 sm:space-x-3 mb-2 justify-center"
            inputClassName={`w-10 h-10 sm:w-12 sm:h-12 font-semibold text-black text-lg text-center rounded-md bg-transparent border focus:outline-none focus:border-green-600 transition ${
              errors.otp ? "border-red-500" : "border-[#3c3c51]"
            }`}
          />
        </div>
        {errors.otp && (
          <p className="text-center text-sm font-medium text-red-600" role="alert">
            {errors.otp}
          </p>
        )}

        <div className="text-center font-medium text-gray-600 text-sm mt-2">
          {countdown.expired ? (
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={resendOtp.isPending}
              className="text-green-600 font-semibold hover:underline"
            >
              {resendOtp.isPending ? "Sending OTP..." : "Get / Resend OTP"}
            </button>
          ) : (
            <p className="font-medium">
              OTP expires in <span className="text-green-600 font-semibold">{countdown.formatted}</span>
            </p>
          )}
        </div>

        <PasswordInput
          aria-label="new password"
          autoComplete="new-password"
          placeholder="New password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          className={passwordClass(mismatch)}
          toggleClassName="absolute right-4 top-4 text-gray-500"
          iconSize={20}
        />
        {errors.newPassword && <p className="-mt-4 text-sm font-medium text-red-600">{errors.newPassword}</p>}
        <div className="-mt-4 rounded-md bg-white/80 px-3 py-2">
          <PasswordRules value={newPassword} />
        </div>

        <PasswordInput
          aria-label="new password confirmation"
          autoComplete="new-password"
          placeholder="Confirm new password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          className={passwordClass(mismatch)}
          toggleClassName="absolute right-4 top-4 text-gray-500"
          iconSize={20}
        />
        {mismatch && (
          <p className="text-sm font-bold text-red-500" role="alert">
            Passwords do not match.
          </p>
        )}

        {message && (
          <p
            role="status"
            className={`text-center font-semibold text-sm transition-all duration-700 ${
              message.toLowerCase().includes("success") ? "text-green-600 animate-pulse" : "text-red-600"
            }`}
          >
            {message}
          </p>
        )}

        <button
          type="button"
          onClick={handleResetPassword}
          disabled={resetPassword.isPending}
          className="w-full bg-[#11860F] text-white font-semibold py-4 rounded-lg hover:bg-[#0c670b] transition disabled:opacity-60"
        >
          {resetPassword.isPending ? "Resetting..." : "Set New Password"}
        </button>
      </div>
      <Toaster />
    </div>
  );
};

export default ResetPassword;
