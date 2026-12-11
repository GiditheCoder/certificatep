import { z } from "zod";
import * as rules from "@/lib/validation";
import type { Application, ApplicationInput } from "@/types/api";

/** Text fields of the application form, named as POST/PATCH /application expects them. */
export interface ApplicationTextFields {
  fullNames: string;
  placeOfOrigin: string;
  homeAddress: string;
  residentialAddress: string;
  dateOfBirth: string;
  placeOfBirth: string;
  fatherName: string;
  fatherHomeAddress: string;
  motherName: string;
  motherHomeAddress: string;
  motherMaidenName: string;
  purpose: string;
  phone: string;
  fatherPhone: string;
  communityHeadName: string;
  communityHeadContact: string;
}

export interface ApplicationFormValues extends ApplicationTextFields {
  /** Only newly picked files; already-uploaded ones are in `SavedFiles`. */
  passport: File | null;
  communityHeadDocument: File | null;
}

/** URLs of files already stored on the backend for this application. */
export interface SavedFiles {
  passport: string | null;
  communityHeadDocument: string | null;
}

export type FormErrors = Partial<Record<keyof ApplicationFormValues, string>>;

export const MAX_FILE_BYTES = 3 * 1024 * 1024;

export const EMPTY_FORM: ApplicationFormValues = {
  fullNames: "",
  placeOfOrigin: "",
  homeAddress: "",
  residentialAddress: "",
  dateOfBirth: "",
  placeOfBirth: "",
  fatherName: "",
  fatherHomeAddress: "",
  motherName: "",
  motherHomeAddress: "",
  motherMaidenName: "",
  purpose: "",
  phone: "",
  fatherPhone: "",
  communityHeadName: "",
  communityHeadContact: "",
  passport: null,
  communityHeadDocument: null,
};

export const NO_SAVED_FILES: SavedFiles = { passport: null, communityHeadDocument: null };

export interface FieldSpec {
  name: keyof ApplicationTextFields;
  label: string;
  placeholder?: string;
  hint?: string;
  required?: boolean;
  /** "date" uses the date-of-birth picker. */
  kind?: "text" | "date" | "tel";
  autoComplete?: string;
}

/** The form, section by section, in the order the LGA's paper form asks. */
export const FORM_SECTIONS: ReadonlyArray<{ title: string; fields: readonly FieldSpec[] }> = [
  {
    title: "About you",
    fields: [
      { name: "fullNames", label: "Name of applicant", placeholder: "John Doe", required: true, autoComplete: "name" },
      { name: "placeOfOrigin", label: "Place of origin", placeholder: "e.g. Akoko", hint: "Your town or village within the local government.", required: true },
      { name: "homeAddress", label: "Home address (within the local government)", placeholder: "No 4, Akoko Road, Owode", required: true },
      {
        name: "residentialAddress",
        label: "Present place of residence",
        placeholder: "No 5, Abeokuta Road, Lagos",
        hint: "Only if different from your home address.",
        autoComplete: "street-address",
      },
      { name: "dateOfBirth", label: "Date of birth", required: true, kind: "date" },
      { name: "placeOfBirth", label: "Place of birth", placeholder: "e.g. Obada", required: true },
    ],
  },
  {
    title: "Parents",
    fields: [
      { name: "fatherName", label: "Name of father", placeholder: "Okoro Doe", required: true },
      { name: "fatherHomeAddress", label: "Father's home address (within the local government)", placeholder: "No 8, Akoko Road, Owode", required: true },
      { name: "motherName", label: "Name of mother", placeholder: "Martha Doe", required: true },
      {
        name: "motherHomeAddress",
        label: "Mother's home address",
        placeholder: "No 9, Akoko Road, Owode",
        hint: "Only if different, within the local government.",
      },
      { name: "motherMaidenName", label: "Mother's maiden name", placeholder: "Amos", required: true },
    ],
  },
  {
    title: "Contact and purpose",
    fields: [
      { name: "purpose", label: "Purpose for which the identification is required", placeholder: "e.g. School admission", required: true },
      { name: "phone", label: "Telephone number", placeholder: "08012345678", required: true, kind: "tel", autoComplete: "tel" },
      { name: "fatherPhone", label: "Father's phone number", placeholder: "08012345678", kind: "tel" },
    ],
  },
];

/** Shown at the end of the form, after the passport photograph, with the letter upload. */
export const COMMUNITY_HEAD_SECTION: { title: string; fields: readonly FieldSpec[] } = {
  title: "Community head",
  fields: [
    { name: "communityHeadName", label: "Name of community head", placeholder: "Mr Ajayi Isaac" },
    { name: "communityHeadContact", label: "Community head's phone number", placeholder: "08012345678", kind: "tel" },
  ],
};

/** Characters each field accepts while typing (others are ignored). */
export const INPUT_FILTERS: Partial<Record<keyof ApplicationTextFields, RegExp>> = {
  phone: /^[\d+\s\-()]*$/,
  fatherPhone: /^[\d+\s\-()]*$/,
  communityHeadContact: /^[\d+\s\-()]*$/,
};

/** Maps an application returned by the backend onto the form. */
export const applicationToForm = (app: Application): ApplicationFormValues => ({
  ...EMPTY_FORM,
  fullNames: app.fullNames ?? "",
  placeOfOrigin: app.placeOfOrigin ?? "",
  homeAddress: app.homeAddress ?? "",
  residentialAddress: app.residentialAddress ?? "",
  dateOfBirth: app.dateOfBirth ? app.dateOfBirth.slice(0, 10) : "",
  placeOfBirth: app.placeOfBirth ?? "",
  fatherName: app.fatherName ?? "",
  fatherHomeAddress: app.fatherHomeAddress ?? "",
  motherName: app.motherName ?? "",
  motherHomeAddress: app.motherHomeAddress ?? "",
  motherMaidenName: app.motherMaidenName ?? "",
  purpose: app.purpose ?? "",
  phone: app.phone ?? "",
  fatherPhone: app.fatherPhone ?? "",
  communityHeadName: app.communityHeadName ?? "",
  communityHeadContact: app.communityHeadContact ?? "",
});

/** What is sent to the backend: text trimmed, phones in the local 080… form, empty optionals left out. */
export const toApplicationInput = (values: ApplicationFormValues): ApplicationInput => {
  const text = (value: string) => value.trim();
  const optional = (value: string) => value.trim() || undefined;
  return {
    fullNames: text(values.fullNames),
    placeOfOrigin: text(values.placeOfOrigin),
    homeAddress: text(values.homeAddress),
    residentialAddress: optional(values.residentialAddress),
    dateOfBirth: text(values.dateOfBirth),
    placeOfBirth: text(values.placeOfBirth),
    fatherName: text(values.fatherName),
    fatherHomeAddress: text(values.fatherHomeAddress),
    motherName: text(values.motherName),
    motherHomeAddress: optional(values.motherHomeAddress),
    motherMaidenName: text(values.motherMaidenName),
    purpose: text(values.purpose),
    phone: rules.toLocalPhone(values.phone.trim()),
    fatherPhone: values.fatherPhone.trim() ? rules.toLocalPhone(values.fatherPhone.trim()) : undefined,
    communityHeadName: optional(values.communityHeadName),
    communityHeadContact: values.communityHeadContact.trim() ? rules.toLocalPhone(values.communityHeadContact.trim()) : undefined,
    passport: values.passport,
    communityHeadDocument: values.communityHeadDocument,
  };
};

/** Comparable fingerprint of the form, used to skip no-op updates. */
export const snapshotOf = (values: ApplicationFormValues): string =>
  JSON.stringify(
    Object.entries(values).map(([key, value]) => [
      key,
      value instanceof File ? `file:${value.name}:${value.size}:${value.lastModified}` : value,
    ])
  );

const address = (label: string) =>
  rules.required(label, 250).pipe(z.string().min(5, "Enter the full address."));
const optionalAddress = z
  .string()
  .trim()
  .max(250, "Keep the address under 250 characters.")
  .refine((value) => value === "" || value.length >= 5, "Enter the full address, or leave it empty.");
const optionalPhone = z
  .string()
  .trim()
  .refine((value) => value === "" || rules.phone.safeParse(value).success, "Enter a valid phone number, or leave it empty.");

const textSchema = z.object({
  fullNames: rules.fullName("Name of applicant"),
  placeOfOrigin: rules.required("Place of origin", 100),
  homeAddress: address("Home address"),
  residentialAddress: optionalAddress,
  dateOfBirth: z
    .string()
    .min(1, "Date of birth is required.")
    .refine((value) => !Number.isNaN(Date.parse(value)), "Enter a valid date.")
    .refine((value) => new Date(value) <= new Date(), "Date of birth cannot be in the future.")
    .refine((value) => new Date(value).getFullYear() >= 1900, "Enter a date after 1900."),
  placeOfBirth: rules.required("Place of birth", 100),
  fatherName: rules.fullName("Father's name"),
  fatherHomeAddress: address("Father's home address"),
  motherName: rules.fullName("Mother's name"),
  motherHomeAddress: optionalAddress,
  motherMaidenName: rules.personName("Mother's maiden name"),
  purpose: rules.required("Purpose", 200).pipe(z.string().min(3, "Say what the certificate is for.")),
  phone: rules.phone,
  fatherPhone: optionalPhone,
  communityHeadName: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || rules.fullName("Name of community head").safeParse(value).success,
      "Enter the community head's full name, or leave it empty."
    ),
  communityHeadContact: optionalPhone,
});

export const validateApplication = (values: ApplicationFormValues, saved: SavedFiles): FormErrors => {
  const errors = rules.fieldErrors(textSchema, values) as FormErrors;
  if (!values.passport && !saved.passport) errors.passport = "Passport photograph is required.";
  return errors;
};

/** The applicant confirms this before paying or resubmitting. */
export const DECLARATION =
  "I declare that the information I have provided in this application is true, complete and correct to the best of my knowledge. I understand that giving false information may lead to the rejection of this application or the revocation of any certificate issued, and may attract legal penalties.";
