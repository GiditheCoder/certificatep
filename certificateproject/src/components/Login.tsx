import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, type Location } from "react-router-dom";
import StateLogo from "../images/owode.jpeg";
import Bg from "../images/Bg.png";
import { useLogin } from "@/api/auth";
import { useUser } from "@/context/userContext";
import { useFormFields } from "@/hooks/useFormFields";
import { getErrorMessage } from "@/lib/http";
import { z } from "zod";
import * as rules from "@/lib/validation";
import PasswordInput from "@/components/ui/PasswordInput";
import Toaster from "@/components/ui/Toaster";

const fieldClass = (hasError: boolean) =>
  `rounded-md px-3 py-2 text-sm sm:text-base font-medium w-full focus:outline-none focus:ring-1 pr-10 ${
    hasError ? "border-2 border-red-500 focus:ring-red-500" : "border border-gray-300 focus:ring-green-600"
  }`;

// Sign-in only checks the format: existing passwords may predate the strong-password rule.
const loginSchema = z.object({
  email: rules.email,
  password: z.string().min(1, "Password is required."),
});

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { updateUser } = useUser();
  const login = useLogin();
  const routeState = location.state as { from?: Location; email?: string; verified?: boolean } | null;
  const { values, errors, setErrors, handleChange, validate } = useFormFields({
    email: routeState?.email ?? "",
    password: "",
  });
  const [message, setMessage] = useState("");

  // RequireAuth sends signed-out users here with the page they wanted in state.from.
  const redirectTo = routeState?.from?.pathname ?? "/dashboard";

  const handleSignIn = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    const valid = validate(rules.fieldErrors(loginSchema, values));
    if (!valid) return;

    try {
      const result = await login.mutateAsync({ email: values.email.trim(), password: values.password });
      updateUser(result.userObj);
      setMessage("Login successful!");
      setTimeout(() => navigate(redirectTo, { replace: true }), 1000);
    } catch (error) {
      // Put the backend's message under the field it is about.
      const text = getErrorMessage(error, "Login failed. Please try again.");
      const lower = text.toLowerCase();
      if (lower.includes("email")) setErrors({ email: text });
      else if (lower.includes("password")) setErrors({ password: text });
      else if (lower.includes("credential")) {
        setErrors({ email: "Invalid email or password.", password: "Invalid email or password." });
      } else setMessage(text);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-cover bg-center px-4 sm:px-6"
      style={{ backgroundImage: `url(${Bg})` }}
    >
      <div className="bg-white w-full max-w-sm sm:max-w-md rounded-lg shadow-md p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <img src={StateLogo} alt="State Logo" className="w-12 h-12 sm:w-16 sm:h-16 mb-3" />
          <h2 className="text-base sm:text-lg font-semibold text-gray-800">Obafemi Owode Local Government</h2>
          <p className="text-xs sm:text-sm font-medium text-gray-500">Welcome Back</p>
          <p className="text-xs sm:text-sm font-medium text-gray-500">Sign in to your LGA Certificate account</p>
        </div>

        {routeState?.verified && (
          <p className="mb-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-center text-sm text-green-800" role="status">
            Your email is verified. Sign in to continue.
          </p>
        )}
        <form onSubmit={handleSignIn} className="space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              id="email"
              type="email"
              name="email"
              autoComplete="email"
              value={values.email}
              onChange={handleChange}
              placeholder="johndoe@example.com"
              aria-invalid={Boolean(errors.email) || undefined}
              className={fieldClass(Boolean(errors.email))}
            />
            {errors.email && <p className="text-xs font-medium text-red-600 mt-1">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="password" className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              aria-label="password"
              value={values.password}
              onChange={handleChange}
              placeholder="••••••••"
              aria-invalid={Boolean(errors.password) || undefined}
              wrapperClassName="relative mb-1"
              className={fieldClass(Boolean(errors.password))}
            />
            {errors.password && <p className="text-xs font-medium text-red-600 mt-1">{errors.password}</p>}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs sm:text-sm gap-2">
            <label className="flex items-center space-x-2 text-gray-600">
              <input type="checkbox" className="rounded border-gray-300" />
              <span>Remember for 30 days</span>
            </label>
            <Link to="/forgot-password" className="text-[#11860F] font-medium">
              Forgot password
            </Link>
          </div>

          {message && (
            <p
              role={message.toLowerCase().includes("success") ? "status" : "alert"}
              className={`text-sm text-center font-medium ${
                message.toLowerCase().includes("success") ? "text-green-600" : "text-red-600"
              }`}
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            className="w-full bg-[#11860F] text-white font-semibold py-2.5 sm:py-3 text-sm sm:text-base rounded-md hover:bg-[#0c670b] transition-colors disabled:opacity-50"
            disabled={login.isPending}
          >
            {login.isPending ? "Signing in..." : "Sign in"}
          </button>

          <p className="text-center text-xs font-medium sm:text-sm text-gray-500">
            Don’t have an account?{" "}
            <Link to="/signup" className="text-green-700 font-medium">
              Create account
            </Link>
          </p>
        </form>

        <div className="mt-6 flex justify-center">
          <Link
            to="/"
            className="flex items-center font-medium text-xs sm:text-sm text-gray-600 hover:text-green-700"
          >
            <span className="mr-2 font-medium">←</span> Back to home
          </Link>
        </div>
      </div>
      <Toaster />
    </div>
  );
};

export default Login;
