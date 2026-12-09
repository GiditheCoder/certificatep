import { useState, type FormEvent } from "react";
import { toast } from "react-toastify";
import { z } from "zod";
import { Loader2, UserPlus } from "lucide-react";
import { ALERT_SUCCESS, BUTTON_PRIMARY, CARD, FIELD_ERROR, LABEL, inputClass } from "@/components/staff/styles";
import { useRegisterAdmin, type RegisterAdminInput } from "@/api/admin";
import { useLgas } from "@/api/locations";
import { useFormFields } from "@/hooks/useFormFields";
import { getErrorMessage } from "@/lib/http";
import * as rules from "@/lib/validation";

const INITIAL: RegisterAdminInput = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  position: "",
  staffID: "",
  lga: "",
};

const schema = z.object({
  firstName: rules.personName("First name"),
  lastName: rules.personName("Last name"),
  email: rules.email,
  phone: rules.phone,
  position: rules.required("Position", 80),
  staffID: rules
    .required("Staff ID", 30)
    .pipe(z.string().regex(/^[A-Za-z0-9/-]+$/, "Staff ID can only contain letters, numbers, / and -.")),
  lga: z.string().min(1, "Select the official's LGA."),
});

const TEXT_FIELDS: ReadonlyArray<{
  name: Exclude<keyof RegisterAdminInput, "lga">;
  label: string;
  placeholder: string;
  type?: string;
  autoComplete?: string;
}> = [
  { name: "firstName", label: "First Name", placeholder: "First name", autoComplete: "off" },
  { name: "lastName", label: "Last Name", placeholder: "Last name", autoComplete: "off" },
  { name: "email", label: "Email", placeholder: "official@example.com", type: "email", autoComplete: "off" },
  { name: "phone", label: "Phone", placeholder: "08012345678", type: "tel", autoComplete: "off" },
  { name: "position", label: "Position", placeholder: "e.g. Registrar" },
  { name: "staffID", label: "Staff ID", placeholder: "e.g. OBO/1234" },
];

/** Super admins register an LGA official; the backend emails them their sign-in details. */
const OfficialSignUp = () => {
  const register = useRegisterAdmin();
  const lgas = useLgas("Ogun");
  const { values, errors, handleChange, reset, validate } = useFormFields(INITIAL);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validate(rules.fieldErrors(schema, values))) return;
    try {
      const email = values.email.trim();
      await register.mutateAsync({
        ...values,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email,
        phone: rules.toLocalPhone(values.phone),
        position: values.position.trim(),
        staffID: values.staffID.trim(),
      });
      toast.success("Official registered. Their sign-in details have been emailed to them.");
      setRegisteredEmail(email);
      reset();
    } catch (error) {
      toast.error(getErrorMessage(error, "Something went wrong. Please try again."));
    }
  };

  return (
    <form onSubmit={handleSubmit} className={`${CARD} max-w-3xl`} noValidate>
      <header className="flex items-center gap-3 border-b border-gray-100 px-5 py-4 sm:px-6">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-600 ring-1 ring-inset ring-green-600/10">
          <UserPlus className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-gray-900">Official's details</h2>
          <p className="text-sm text-gray-500">All fields are required.</p>
        </div>
      </header>

      <div className="space-y-5 p-5 sm:p-6">
        {registeredEmail && (
          <p className={ALERT_SUCCESS} role="status">
            {registeredEmail} was registered. You can register another official below.
          </p>
        )}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {TEXT_FIELDS.map((field) => (
            <div key={field.name}>
              <label htmlFor={`official-${field.name}`} className={LABEL}>
                {field.label}
              </label>
              <input
                id={`official-${field.name}`}
                name={field.name}
                type={field.type ?? "text"}
                autoComplete={field.autoComplete}
                value={values[field.name]}
                onChange={handleChange}
                placeholder={field.placeholder}
                aria-invalid={Boolean(errors[field.name]) || undefined}
                className={inputClass(Boolean(errors[field.name]))}
              />
              {errors[field.name] && <p className={FIELD_ERROR}>{errors[field.name]}</p>}
            </div>
          ))}

          <div className="sm:col-span-2">
            <label htmlFor="official-lga" className={LABEL}>
              LGA
            </label>
            <select
              id="official-lga"
              name="lga"
              value={values.lga}
              onChange={handleChange}
              disabled={lgas.isLoading}
              aria-invalid={Boolean(errors.lga) || undefined}
              className={inputClass(Boolean(errors.lga))}
            >
              <option value="">{lgas.isLoading ? "Loading LGAs..." : "Select the LGA"}</option>
              {(lgas.data ?? []).map((lga) => (
                <option key={lga} value={lga}>
                  {lga}
                </option>
              ))}
            </select>
            {lgas.isError && <p className={FIELD_ERROR}>Could not load the LGAs. Refresh to try again.</p>}
            {errors.lga && <p className={FIELD_ERROR}>{errors.lga}</p>}
          </div>
        </div>
      </div>

      <div className="flex justify-end border-t border-gray-100 px-5 py-4 sm:px-6">
        <button type="submit" disabled={register.isPending} className={BUTTON_PRIMARY}>
          {register.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {register.isPending ? "Registering…" : "Register official"}
        </button>
      </div>
    </form>
  );
};

export default OfficialSignUp;
