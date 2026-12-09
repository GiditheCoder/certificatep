import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Bg from "../images/Bg.png";
import type { ChangePasswordInput } from "@/api/auth";
import { AUDIENCE_ROUTES, useChangePasswordFor, type Audience } from "@/components/auth/audience";
import { useFormFields } from "@/hooks/useFormFields";
import { getErrorMessage } from "@/lib/http";
import { isStrongPassword } from "@/lib/validation";
import { getRole, homePathFor } from "@/lib/session";
import PasswordInput from "@/components/ui/PasswordInput";
import PasswordRules from "@/components/ui/PasswordRules";
import Toaster from "@/components/ui/Toaster";

const INITIAL: ChangePasswordInput = { oldPassword: "", newPassword: "", confirmNewPassword: "" };

const FIELDS = [
  { name: "oldPassword", label: "Old Password", autoComplete: "current-password" },
  { name: "newPassword", label: "New Password", autoComplete: "new-password" },
  { name: "confirmNewPassword", label: "Confirm New Password", autoComplete: "new-password" },
] as const;

const ChangePassword = ({ audience = "applicant" }: { audience?: Audience }) => {
  const role = getRole();
  // Staff go back to their own home: super admins and officials have different ones.
  const home = audience === "staff" && role ? homePathFor(role) : AUDIENCE_ROUTES[audience].home;
  const navigate = useNavigate();
  const changePassword = useChangePasswordFor(audience);
  const { values, errors, handleChange, reset, validate } = useFormFields(INITIAL);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const valid = validate({
      oldPassword: values.oldPassword.trim() ? "" : "Old password is required.",
      newPassword: !values.newPassword.trim()
        ? "New password is required."
        : !isStrongPassword(values.newPassword)
          ? "Use 8+ characters with a letter, a number and a special character, and no spaces."
          : values.newPassword === values.oldPassword
            ? "Choose a password different from your old one."
            : "",
      confirmNewPassword: !values.confirmNewPassword.trim()
        ? "Please confirm your new password."
        : values.newPassword !== values.confirmNewPassword
          ? "Passwords do not match."
          : "",
    });
    if (!valid) return;

    try {
      await changePassword.mutateAsync(values);
      toast.success("Password changed successfully.");
      reset();
      setTimeout(() => navigate(home), 1500);
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Unable to change password. Check your current password and try again.")
      );
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-cover bg-center px-4 sm:px-6"
      style={{ backgroundImage: `url(${Bg})` }}
    >
      <div className="bg-white shadow-md rounded-md p-6 w-full max-w-md">
        <h1 className="text-2xl font-semibold text-center mb-6 text-black">Change Password</h1>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {FIELDS.map(({ name, label, autoComplete }) => (
            <div key={name}>
              <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
                {label}
              </label>
              <PasswordInput
                id={name}
                name={name}
                aria-label={label.toLowerCase()}
                autoComplete={autoComplete}
                value={values[name]}
                onChange={handleChange}
                disabled={changePassword.isPending}
                placeholder={`Enter ${label.toLowerCase()}`}
                className={`w-full border rounded-md px-3 py-2 pr-10 focus:ring-2 focus:outline-none ${
                  errors[name] ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-green-500"
                }`}
                toggleClassName="absolute inset-y-0 right-3 flex items-center text-gray-500 hover:text-green-600"
              />
              {errors[name] && <p className="text-xs text-red-600 mt-1">{errors[name]}</p>}
              {name === "newPassword" && <PasswordRules value={values.newPassword} />}
            </div>
          ))}

          <button
            type="submit"
            disabled={changePassword.isPending}
            className={`w-full bg-[#11860F] text-white py-2 rounded-md font-semibold transition ${
              changePassword.isPending ? "opacity-60 cursor-not-allowed" : "hover:bg-[#0c670b]"
            }`}
          >
            {changePassword.isPending ? "Changing..." : "Change Password"}
          </button>
          <Link
            to={home}
            className="block w-full text-center text-sm font-medium text-gray-600 hover:text-[#11860F]"
          >
            Back
          </Link>
        </form>
      </div>
      <Toaster />
    </div>
  );
};

export default ChangePassword;
