import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import StateLogo from "../images/owode.jpeg";
import Bg from "../images/Bg.png";
import { z } from "zod";
import { useSignup, type SignupInput } from "@/api/auth";
import { useFormFields } from "@/hooks/useFormFields";
import { getErrorMessage } from "@/lib/http";
import { rememberPendingSignup } from "@/lib/pendingSignup";
import * as rules from "@/lib/validation";
import PasswordInput from "@/components/ui/PasswordInput";
import PasswordRules from "@/components/ui/PasswordRules";

const INITIAL: Required<SignupInput> = {
  firstName: "",
  middleName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
};

const schema = z
  .object({
    firstName: rules.personName("First name"),
    middleName: z.union([z.literal(""), rules.personName("Middle name")]),
    lastName: rules.personName("Last name"),
    email: rules.email,
    phone: rules.phone,
    password: rules.strongPassword,
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .superRefine(rules.matchPasswords("password", "confirmPassword"));

const NAME_FIELDS = [
  { name: "firstName", label: "First Name", placeholder: "John" },
  { name: "middleName", label: "Middle Name (optional)", placeholder: "Michael" },
  { name: "lastName", label: "Last Name", placeholder: "Doe" },
] as const;

const inputClass = (hasError: boolean, extra = "") =>
  `border rounded-md px-3 py-2 w-full font-medium focus:ring-1 ${extra} ${
    hasError ? "border-red-600 focus:ring-red-600" : "border-gray-300 focus:ring-green-600"
  }`;

const EYE_TOGGLE = "absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-gray-500";

const SignUp = () => {
  const navigate = useNavigate();
  const signup = useSignup();
  const { values, errors, handleChange, validate } = useFormFields(INITIAL);
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    const valid = validate(rules.fieldErrors(schema, values));
    if (!valid) return;

    try {
      const email = values.email.trim();
      await signup.mutateAsync({
        ...values,
        firstName: values.firstName.trim(),
        // Optional: left out when empty, as the backend rejects an empty middle name.
        middleName: values.middleName.trim() || undefined,
        lastName: values.lastName.trim(),
        email,
        phone: rules.toLocalPhone(values.phone),
      });
      rememberPendingSignup(email, values.password);
      toast.success("Account created! Enter the code we emailed you.", { autoClose: 3000 });
      navigate("/verify-email", { state: { email } });
    } catch (error) {
      const text = getErrorMessage(error, "Something went wrong. Please try again.");
      toast.error(text, { autoClose: 4000 });
      setMessage(text);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-cover bg-center bg-no-repeat bg-fixed px-4"
      style={{ backgroundImage: `url(${Bg})` }}
    >
      <div className="bg-white w-full max-w-md md:max-w-2xl rounded-lg shadow-md p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <img src={StateLogo} alt="State Logo" className="w-16 h-16 mb-3" />
          <h2 className="text-lg font-semibold text-gray-800">Obafemi Owode Local Government</h2>
          <p className="text-sm font-medium text-gray-500">Fill in your details to create your account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {NAME_FIELDS.map((field) => (
              <div key={field.name}>
                <label htmlFor={field.name} className="block text-sm font-medium text-gray-700 mb-1">
                  {field.label}
                </label>
                <input
                  id={field.name}
                  type="text"
                  name={field.name}
                  autoComplete={field.name === "firstName" ? "given-name" : field.name === "lastName" ? "family-name" : "additional-name"}
                  value={values[field.name]}
                  onChange={handleChange}
                  placeholder={field.placeholder}
                  className={inputClass(Boolean(errors[field.name]))}
                />
                {errors[field.name] && <p className="text-xs text-red-600 mt-1">{errors[field.name]}</p>}
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              name="email"
              autoComplete="email"
              value={values.email}
              onChange={handleChange}
              placeholder="johndoe@example.com"
              className={inputClass(Boolean(errors.email))}
            />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number (e.g. 08123456789)
            </label>
            <input
              id="phone"
              type="tel"
              name="phone"
              autoComplete="tel"
              value={values.phone}
              onChange={handleChange}
              placeholder="08123456789"
              className={inputClass(Boolean(errors.phone))}
            />
            {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <PasswordInput
                id="password"
                name="password"
                autoComplete="new-password"
                aria-label="password"
                value={values.password}
                onChange={handleChange}
                placeholder="Create a strong password"
                className={inputClass(Boolean(errors.password), "pr-10")}
                toggleClassName={EYE_TOGGLE}
              />
              {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password}</p>}
              <PasswordRules value={values.password} />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                Confirm Password
              </label>
              <PasswordInput
                id="confirmPassword"
                name="confirmPassword"
                autoComplete="new-password"
                aria-label="password confirmation"
                value={values.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm password"
                className={inputClass(Boolean(errors.confirmPassword), "pr-10")}
                toggleClassName={EYE_TOGGLE}
              />
              {errors.confirmPassword && <p className="text-xs text-red-500 mt-1">{errors.confirmPassword}</p>}
            </div>
          </div>

          {message && <p className="text-sm text-center mt-2 text-gray-700">{message}</p>}

          <button
            type="submit"
            className="w-full bg-[#11860F] text-white font-semibold py-3 rounded-md hover:bg-[#0c670b] transition-colors disabled:opacity-60"
            disabled={signup.isPending}
          >
            {signup.isPending ? "Creating Account..." : "Get started"}
          </button>

          <p className="text-center text-sm font-semibold text-gray-500 mt-4">
            Already have an account?{" "}
            <Link to="/login" className="text-[#11860F] font-medium">
              Log in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default SignUp;
