import { useState, type FormEvent } from "react";
import { toast } from "react-toastify";
import { useVerifyEmail } from "@/api/auth";
import { useCountdown } from "@/hooks/useCountdown";
import { getErrorMessage } from "@/lib/http";
import OtpInput from "@/components/ui/OtpInput";
import { OTP_LENGTH, emptyOtp } from "@/components/ui/otp";

const OTP_LIFETIME_SECONDS = 10 * 60;
const BUTTON =
  "w-full bg-[#11860F] text-white font-semibold py-3 rounded-md hover:bg-[#0b5b0a] transition-colors disabled:opacity-60";

interface VerifyEmailCodeFormProps {
  email: string;
  /** Called after the backend accepts the code. */
  onVerified: () => void;
  /** When given, a "Resend OTP" button appears once the code expires. Resolve to restart the timer. */
  onResend?: () => Promise<void>;
}

/** Enter the 6-digit email code, with expiry timer and optional resend. */
const VerifyEmailCodeForm = ({ email, onVerified, onResend }: VerifyEmailCodeFormProps) => {
  const verifyEmail = useVerifyEmail();
  const countdown = useCountdown(OTP_LIFETIME_SECONDS);
  const [otp, setOtp] = useState(emptyOtp);
  const [resending, setResending] = useState(false);

  const handleVerify = async (event: FormEvent) => {
    event.preventDefault();
    const code = otp.join("");
    if (code.length < OTP_LENGTH) {
      toast.warn("Please enter the 6-digit OTP sent to your email.");
      return;
    }
    try {
      await verifyEmail.mutateAsync({ email, otp: code });
      toast.success("Email verified successfully!");
      onVerified();
    } catch (error) {
      toast.error(getErrorMessage(error, "Invalid OTP or verification failed."), { autoClose: 4000 });
    }
  };

  const handleResend = async () => {
    if (!onResend) return;
    setResending(true);
    try {
      await onResend();
      setOtp(emptyOtp());
      countdown.restart();
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      <form onSubmit={handleVerify} className="space-y-6">
        <OtpInput
          value={otp}
          onChange={setOtp}
          disabled={verifyEmail.isPending}
          className="flex justify-center space-x-3 sm:space-x-4 mb-2"
          inputClassName="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 text-center text-lg sm:text-xl border border-gray-400 rounded-md font-semibold text-black focus:outline-none focus:border-green-600 transition-all"
        />
        <button type="submit" disabled={verifyEmail.isPending} className={BUTTON}>
          {verifyEmail.isPending ? "Verifying..." : "Verify Email"}
        </button>
      </form>

      <div className="mt-6">
        <p className="text-sm text-gray-600">
          OTP expires in <strong>{countdown.formatted}</strong>
        </p>
        <div
          className="mt-3 w-full bg-gray-200 rounded-full h-2"
          role="progressbar"
          aria-label="Time until the code expires"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(countdown.progress * 100)}
        >
          <div
            className="bg-green-600 h-2 rounded-full transition-all duration-1000 ease-linear"
            style={{ width: `${countdown.progress * 100}%` }}
          />
        </div>

        {onResend && countdown.expired && (
          <button type="button" onClick={handleResend} disabled={resending} className={`mt-4 ${BUTTON}`}>
            {resending ? "Resending..." : "Resend OTP"}
          </button>
        )}
      </div>
    </>
  );
};

export default VerifyEmailCodeForm;
