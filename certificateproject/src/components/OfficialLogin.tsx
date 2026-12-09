import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, type Location } from "react-router-dom";
import { z } from "zod";
import StateLogo from "../images/owode.jpeg";
import { useAdminLogin } from "@/api/admin";
import { useUser } from "@/context/userContext";
import { useFormFields } from "@/hooks/useFormFields";
import { getErrorMessage } from "@/lib/http";
import { homePathFor, isStaffRole } from "@/lib/session";
import * as rules from "@/lib/validation";
import PasswordInput from "@/components/ui/PasswordInput";
import Toaster from "@/components/ui/Toaster";

const schema = z.object({
  email: rules.email,
  password: z.string().min(1, "Password is required."),
});

const fieldClass = (hasError: boolean) =>
  `rounded-md px-3 py-2 text-sm sm:text-base font-medium w-full focus:outline-none focus:ring-1 ${
    hasError ? "border-2 border-red-500 focus:ring-red-500" : "border border-gray-300 focus:ring-green-600"
  }`;

/** Sign-in for LGA officials (admin) and super admins; each goes to their own home screen. */
const OfficialLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { updateUser } = useUser();
  const login = useAdminLogin();
  const { values, errors, setErrors, handleChange, validate } = useFormFields({ email: "", password: "" });
  const [message, setMessage] = useState("");
  const from = (location.state as { from?: Location } | null)?.from?.pathname;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    if (!validate(rules.fieldErrors(schema, values))) return;

    try {
      const { admin } = await login.mutateAsync({ email: values.email.trim(), password: values.password });
      if (!isStaffRole(admin.role)) {
        setMessage("This account is not a staff account. Contact support.");
        return;
      }
      updateUser(admin);
      navigate(from ?? homePathFor(admin.role), { replace: true });
    } catch (error) {
      const text = getErrorMessage(error, "Login failed. Please try again.");
      const lower = text.toLowerCase();
      if (lower.includes("credential")) {
        setErrors({ email: "Invalid email or password.", password: "Invalid email or password." });
      } else if (lower.includes("email")) setErrors({ email: text });
      else if (lower.includes("password")) setErrors({ password: text });
      else setMessage(text);
    }
  };

  return (
    <div className="flex min-h-screen">
      <div className="hidden lg:flex w-1/2 bg-[#11860F] flex-col justify-center items-center text-white p-10">
        <img src={StateLogo} alt="" className="w-56 h-auto mb-6" />
        <p className="text-2xl font-semibold">Obafemi Owode Local Government</p>
        <p className="text-lg font-medium mt-2">L.G.A</p>
      </div>

      <main className="flex flex-col justify-center items-center w-full lg:w-1/2 px-8 sm:px-12">
        <div className="w-full max-w-md">
          <div className="flex flex-col items-center mb-8">
            <img src={StateLogo} alt="State Logo" className="w-14 h-14 mb-3" />
            <h1 className="text-gray-800 font-semibold text-lg">Obafemi Owode Local Government</h1>
            <p className="text-sm text-gray-500 font-medium mt-1">Welcome Back</p>
            <p className="text-xs text-gray-500 font-medium">Sign in to your L.G.A account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email
              </label>
              <input
                id="email"
                type="email"
                name="email"
                autoComplete="username"
                value={values.email}
                onChange={handleChange}
                placeholder="example@og.gov"
                aria-invalid={Boolean(errors.email) || undefined}
                className={fieldClass(Boolean(errors.email))}
              />
              {errors.email && <p className="text-xs font-medium text-red-600 mt-1">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <PasswordInput
                id="password"
                name="password"
                autoComplete="current-password"
                aria-label="password"
                value={values.password}
                onChange={handleChange}
                placeholder="Enter your password"
                aria-invalid={Boolean(errors.password) || undefined}
                wrapperClassName="relative mb-1"
                className={`${fieldClass(Boolean(errors.password))} pr-10`}
                toggleClassName="absolute top-1/2 -translate-y-1/2 right-3 text-gray-500 hover:text-green-600"
              />
              {errors.password && <p className="text-xs font-medium text-red-600 mt-1">{errors.password}</p>}
            </div>

            <div className="flex justify-end text-xs sm:text-sm">
              <Link to="/officialforgotpassword" className="text-green-600 font-medium hover:underline">
                Forgot password
              </Link>
            </div>

            {message && (
              <p className="text-sm text-center font-medium text-red-600" role="alert">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={login.isPending}
              className="w-full bg-[#11860F] text-white py-2 rounded-md font-semibold transition hover:bg-[#0c670b] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {login.isPending ? "Signing in..." : "Sign In"}
            </button>

            <div className="flex justify-center">
              <Link to="/" className="flex items-center font-medium text-xs sm:text-sm text-gray-600 hover:text-green-700">
                <span className="mr-2">←</span> Back
              </Link>
            </div>
          </form>
        </div>
      </main>
      <Toaster />
    </div>
  );
};

export default OfficialLogin;
