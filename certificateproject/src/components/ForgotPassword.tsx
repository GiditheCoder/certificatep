import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Bg from "../images/Bg.png";
import { AUDIENCE_ROUTES, useForgotPasswordFor, type Audience } from "@/components/auth/audience";
import { ApiError } from "@/lib/http";
import { email as emailRule } from "@/lib/validation";

const ForgotPassword = ({ audience = "applicant" }: { audience?: Audience }) => {
  const routes = AUDIENCE_ROUTES[audience];
  const navigate = useNavigate();
  const location = useLocation();
  const prefilledEmail = (location.state as { email?: string } | null)?.email ?? "";
  const forgotPassword = useForgotPasswordFor(audience);

  const [email, setEmail] = useState(prefilledEmail);
  const [emailError, setEmailError] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage(null);
    setEmailError("");
    const checked = emailRule.safeParse(email);
    if (!checked.success) {
      setEmailError(checked.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }

    try {
      await forgotPassword.mutateAsync({ email: checked.data });
      setMessage({ type: "success", text: "Password reset code sent to your email." });
      setTimeout(() => navigate(routes.reset, { state: { email: checked.data } }), 1000);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) setEmailError("Email not registered.");
      else setMessage({ type: "error", text: "Error sending reset code. Please try again." });
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-cover bg-center bg-no-repeat bg-fixed"
      style={{ backgroundImage: `url(${Bg})` }}
    >
      <div className="rounded-xl px-8 py-10 w-full max-w-md text-center bg-white/80 backdrop-blur">
        <h2 className="text-3xl font-bold text-[#101828] mb-2">Forgot Password?</h2>
        <p className="text-gray-600 font-medium mb-6">No worries, we’ll send you reset instructions</p>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="text-left">
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="Enter your email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              readOnly={Boolean(prefilledEmail)}
              disabled={forgotPassword.isPending}
              className={`w-full font-medium border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 ${
                emailError ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-[#11860F]"
              }`}
            />
            {emailError && <p className="text-red-500 font-medium text-sm mt-1">{emailError}</p>}
          </div>

          <button
            type="submit"
            disabled={forgotPassword.isPending}
            className={`w-full text-white font-semibold py-2 rounded-lg transition-all duration-200 ${
              forgotPassword.isPending ? "bg-gray-400 cursor-not-allowed" : "bg-[#11860F] hover:bg-green-700"
            }`}
          >
            {forgotPassword.isPending ? "Sending..." : "Reset Password"}
          </button>
        </form>

        {message && (
          <p
            role={message.type === "error" ? "alert" : "status"}
            className={`text-sm mt-3 ${message.type === "success" ? "text-green-600" : "text-red-600"}`}
          >
            {message.text}
          </p>
        )}

        <div className="mt-6">
          <Link
            to={routes.login}
            className="flex items-center justify-center font-medium text-[#475467] text-sm hover:underline"
          >
            ← Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
