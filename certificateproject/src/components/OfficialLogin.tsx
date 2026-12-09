import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, type Location } from "react-router-dom";
import { z } from "zod";
import StateLogo from "../images/owode.jpeg";
import { PASSWORD_CHANGE_REQUIRED, useAdminLogin, useFirstLoginChangePassword } from "@/api/admin";
import { useUser } from "@/context/userContext";
import { useFormFields } from "@/hooks/useFormFields";
import { getErrorMessage, toApiError } from "@/lib/http";
import { homePathFor, isStaffRole } from "@/lib/session";
import * as rules from "@/lib/validation";
import PasswordInput from "@/components/ui/PasswordInput";
import PasswordRules from "@/components/ui/PasswordRules";

const schema = z.object({
  email: rules.email,
  password: z.string().min(1, "Password is required."),
});

const fieldClass = (hasError: boolean) =>
  `rounded-md px-3 py-2 text-sm sm:text-base font-medium w-full focus:outline-none focus:ring-1 ${
    hasError ? "border-2 border-red-500 focus:ring-red-500" : "border border-gray-300 focus:ring-green-600"
  }`;

/**
 * First sign-in: the backend refuses the emailed password until it is replaced. The new password
 * is set here, then the staff member is signed in with it straight away.
 */
const FirstLoginPassword = ({
  email,
  oldPassword,
  onDone,
  onCancel,
}: {
  email: string;
  oldPassword: string;
  onDone: (newPassword: string) => Promise<void>;
  onCancel: () => void;
}) => {
  const changePassword = useFirstLoginChangePassword();
  const { values, errors, handleChange, validate } = useFormFields({ newPassword: "", confirmNewPassword: "" });
  const [message, setMessage] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const busy = changePassword.isPending || signingIn;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    const valid = validate({
      newPassword: !values.newPassword
        ? "Enter a new password."
        : !rules.isStrongPassword(values.newPassword)
          ? "Use 8+ characters with a letter, a number and a special character, and no spaces."
          : values.newPassword === oldPassword
            ? "Choose a password different from the one we emailed you."
            : "",
      confirmNewPassword: values.confirmNewPassword !== values.newPassword ? "Passwords do not match." : "",
    });
    if (!valid) return;
    try {
      await changePassword.mutateAsync({ email, oldPassword, ...values });
    } catch (error) {
      setMessage(getErrorMessage(error, "Could not set your new password. Please try again."));
      return;
    }
    setSigningIn(true);
    try {
      await onDone(values.newPassword);
    } catch (error) {
      setMessage(getErrorMessage(error, "Your password was changed. Please sign in with it."));
      setSigningIn(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">
        <p className="font-semibold">Set a new password</p>
        <p className="mt-1">
          For your security, replace the password we emailed to <span className="font-medium">{email}</span> before you
          sign in.
        </p>
      </div>
      {(["newPassword", "confirmNewPassword"] as const).map((name) => (
        <div key={name}>
          <label htmlFor={name} className="block text-sm font-medium text-gray-700">
            {name === "newPassword" ? "New password" : "Confirm new password"}
          </label>
          <PasswordInput
            id={name}
            name={name}
            autoComplete="new-password"
            value={values[name]}
            onChange={handleChange}
            disabled={busy}
            aria-invalid={Boolean(errors[name]) || undefined}
            wrapperClassName="relative mb-1"
            className={`${fieldClass(Boolean(errors[name]))} pr-10`}
            toggleClassName="absolute top-1/2 -translate-y-1/2 right-3 text-gray-500 hover:text-green-600"
          />
          {errors[name] && <p className="text-xs font-medium text-red-600 mt-1">{errors[name]}</p>}
          {name === "newPassword" && <PasswordRules value={values.newPassword} />}
        </div>
      ))}
      {message && (
        <p className="text-sm text-center font-medium text-red-600" role="alert">
          {message}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="w-full bg-[#11860F] text-white py-2 rounded-md font-semibold transition hover:bg-[#0c670b] disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {changePassword.isPending ? "Saving..." : signingIn ? "Signing in..." : "Set password and sign in"}
      </button>
      <button
        type="button"
        onClick={onCancel}
        disabled={busy}
        className="block w-full text-center text-xs sm:text-sm font-medium text-gray-600 hover:text-green-700"
      >
        ← Back to sign in
      </button>
    </form>
  );
};

/** Sign-in for LGA officials (admin) and super admins; each goes to their own home screen. */
const OfficialLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { updateUser } = useUser();
  const login = useAdminLogin();
  const { values, errors, setErrors, handleChange, validate } = useFormFields({ email: "", password: "" });
  const [message, setMessage] = useState("");
  /** Set when the backend says the emailed password must be replaced first. */
  const [firstLogin, setFirstLogin] = useState<{ email: string; oldPassword: string } | null>(null);
  const from = (location.state as { from?: Location } | null)?.from?.pathname;

  const signIn = async (email: string, password: string) => {
    const { admin } = await login.mutateAsync({ email, password });
    if (!isStaffRole(admin.role)) {
      setMessage("This account is not a staff account. Contact support.");
      return;
    }
    updateUser(admin);
    navigate(from ?? homePathFor(admin.role), { replace: true });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    if (!validate(rules.fieldErrors(schema, values))) return;

    try {
      await signIn(values.email.trim(), values.password);
    } catch (error) {
      if (toApiError(error).code === PASSWORD_CHANGE_REQUIRED) {
        setFirstLogin({ email: values.email.trim(), oldPassword: values.password });
        return;
      }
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

          {firstLogin ? (
            <FirstLoginPassword
              email={firstLogin.email}
              oldPassword={firstLogin.oldPassword}
              onDone={(newPassword) => signIn(firstLogin.email, newPassword)}
              onCancel={() => setFirstLogin(null)}
            />
          ) : (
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
          )}
        </div>
      </main>
    </div>
  );
};

export default OfficialLogin;
