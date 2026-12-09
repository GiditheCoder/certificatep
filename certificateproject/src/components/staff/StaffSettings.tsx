import type { FormEvent } from "react";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import { BadgeCheck, KeyRound, Loader2, ShieldAlert } from "lucide-react";
import type { ChangePasswordInput } from "@/api/auth";
import { useChangePasswordFor } from "@/components/auth/audience";
import { useUser } from "@/context/userContext";
import { useFormFields } from "@/hooks/useFormFields";
import { getErrorMessage } from "@/lib/http";
import { getRole } from "@/lib/session";
import { isStrongPassword } from "@/lib/validation";
import PasswordInput from "@/components/ui/PasswordInput";
import PasswordRules from "@/components/ui/PasswordRules";
import StaffLayout from "./StaffLayout";
import { ALERT_WARNING, BUTTON_PRIMARY, FIELD_ERROR, LABEL, inputClass } from "./styles";
import { Avatar, Card } from "./ui";

const INITIAL: ChangePasswordInput = { oldPassword: "", newPassword: "", confirmNewPassword: "" };

const FIELDS = [
  { name: "oldPassword", label: "Current password", autoComplete: "current-password" },
  { name: "newPassword", label: "New password", autoComplete: "new-password" },
  { name: "confirmNewPassword", label: "Confirm new password", autoComplete: "new-password" },
] as const;

const Detail = ({ label, value }: { label: string; value: string | undefined }) => (
  <div>
    <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</dt>
    <dd className="mt-1 break-words text-sm font-medium text-gray-900">{value || "—"}</dd>
  </div>
);

/** Account settings for any signed-in user: their details and changing their password. */
const StaffSettings = () => {
  const { user } = useUser();
  const role = getRole(user);
  const applicant = role === "applicant";
  const verified = Boolean(user && "state" in user && user.state === "verified");
  const changePassword = useChangePasswordFor(applicant ? "applicant" : "staff");
  const { values, errors, handleChange, reset, validate } = useFormFields(INITIAL);

  const admin = user && "role" in user ? user : null;
  const name = user ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() : "";
  const roleLabel = applicant ? "Applicant" : role === "super_admin" ? "Super admin" : "LGA official";

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const valid = validate({
      oldPassword: values.oldPassword.trim() ? "" : "Enter your current password.",
      newPassword: !values.newPassword.trim()
        ? "Enter a new password."
        : !isStrongPassword(values.newPassword)
          ? "Use 8+ characters with a letter, a number and a special character, and no spaces."
          : values.newPassword === values.oldPassword
            ? "Choose a password different from your current one."
            : "",
      confirmNewPassword: !values.confirmNewPassword.trim()
        ? "Confirm your new password."
        : values.newPassword !== values.confirmNewPassword
          ? "Passwords do not match."
          : "",
    });
    if (!valid) return;
    try {
      await changePassword.mutateAsync(values);
      toast.success("Password changed.");
      reset();
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to change password. Check your current password and try again."));
    }
  };

  return (
    <StaffLayout title="Settings" description="Your account details and password.">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="space-y-6">
        <Card
          title="Profile"
          description={applicant ? "The details you signed up with." : "Contact a super admin to change these details."}
        >
          <div className="mb-6 flex items-center gap-4">
            <Avatar name={name} size="md" />
            <div className="min-w-0">
              <p className="truncate text-base font-semibold capitalize text-gray-900">{name || roleLabel}</p>
              <span className="mt-1 inline-flex items-center rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/15">
                {roleLabel}
              </span>
            </div>
          </div>
          <dl className="grid gap-5 sm:grid-cols-2">
            <Detail label="Email" value={user?.email} />
            <Detail label="Phone" value={user?.phone} />
            {!applicant && (
              <>
                <Detail label="Position" value={admin?.position} />
                <Detail label="Staff ID" value={admin?.staffID} />
                <Detail label="LGA" value={admin?.lga} />
              </>
            )}
          </dl>
        </Card>

        {applicant && (
          <Card title="Email verification">
            {verified ? (
              <p className="flex items-center gap-2.5 text-sm text-gray-700">
                <BadgeCheck className="h-5 w-5 text-green-600" aria-hidden="true" />
                Your email is verified. You can start applications.
              </p>
            ) : (
              <div className={`${ALERT_WARNING} flex flex-wrap items-center justify-between gap-3`}>
                <span className="flex items-center gap-2.5">
                  <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                  Verify your email before you can apply.
                </span>
                <Link to="/request-email-verify" className={BUTTON_PRIMARY}>
                  Verify email
                </Link>
              </div>
            )}
          </Card>
        )}
        </div>

        <Card
          title={
            <span className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-green-600" aria-hidden="true" /> Change password
            </span>
          }
          description="You'll stay signed in on this device."
        >
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {FIELDS.map(({ name: field, label, autoComplete }) => (
              <div key={field}>
                <label htmlFor={field} className={LABEL}>
                  {label}
                </label>
                <PasswordInput
                  id={field}
                  name={field}
                  autoComplete={autoComplete}
                  value={values[field]}
                  onChange={handleChange}
                  disabled={changePassword.isPending}
                  aria-invalid={Boolean(errors[field]) || undefined}
                  className={`${inputClass(Boolean(errors[field]))} pr-11`}
                  toggleClassName="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-green-600"
                />
                {errors[field] && <p className={FIELD_ERROR}>{errors[field]}</p>}
                {field === "newPassword" && <PasswordRules value={values.newPassword} />}
              </div>
            ))}
            <div className="flex justify-end border-t border-gray-100 pt-5">
              <button type="submit" disabled={changePassword.isPending} className={BUTTON_PRIMARY}>
                {changePassword.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {changePassword.isPending ? "Updating…" : "Update password"}
              </button>
            </div>
          </form>
        </Card>
      </div>
    </StaffLayout>
  );
};

export default StaffSettings;
