import { useState, type FormEvent } from "react";
import { toast } from "react-toastify";
import { z } from "zod";
import StateLogo from "../images/owode.jpeg";
import { useRegisterAdmin, type RegisterAdminInput } from "@/api/admin";
import { useLgas } from "@/api/locations";
import { useFormFields } from "@/hooks/useFormFields";
import { getErrorMessage } from "@/lib/http";
import * as rules from "@/lib/validation";
import Toaster from "@/components/ui/Toaster";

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

const inputClass = (hasError: boolean) =>
  `w-full rounded-md px-3 py-2 text-sm font-medium focus:outline-none focus:ring-1 border ${
    hasError ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-green-600"
  }`;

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
    <div className="flex min-h-screen justify-center items-center bg-white">
      <div className="flex flex-col justify-center items-center w-full lg:w-1/2 px-8 sm:px-12 py-12">
        <form onSubmit={handleSubmit} className="w-full max-w-md space-y-5" noValidate>
          <div className="flex flex-col items-center mb-6">
            <img src={StateLogo} alt="State Logo" className="w-14 h-14 mb-2" />
            <h1 className="text-gray-800 font-semibold text-lg">Obafemi Owode Local Government</h1>
            <p className="text-xs font-medium text-gray-500">Register a Local Government Official</p>
          </div>

          {registeredEmail && (
            <p className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800" role="status">
              {registeredEmail} was registered. You can register another official below.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {TEXT_FIELDS.map((field) => (
              <div key={field.name}>
                <label htmlFor={`official-${field.name}`} className="block text-sm font-medium text-gray-700 mb-1">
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
                {errors[field.name] && <p className="text-xs text-red-600 mt-1">{errors[field.name]}</p>}
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="official-lga" className="block text-sm font-medium text-gray-700 mb-1">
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
            {lgas.isError && <p className="text-xs text-red-600 mt-1">Could not load the LGAs. Refresh to try again.</p>}
            {errors.lga && <p className="text-xs text-red-600 mt-1">{errors.lga}</p>}
          </div>

          <button
            type="submit"
            disabled={register.isPending}
            className="w-full bg-[#11860F] text-white py-2 rounded-md font-semibold transition hover:bg-[#0c670b] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {register.isPending ? "Registering..." : "Register Official"}
          </button>
        </form>
      </div>
      <Toaster />
    </div>
  );
};

export default OfficialSignUp;
