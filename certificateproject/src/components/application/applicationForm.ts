import { z } from "zod";
import * as rules from "@/lib/validation";
import type { Application, ApplicationInput } from "@/types/api";

/** Text fields of the application form. */
export interface ApplicationTextFields {
  fullNames: string;
  dateOfBirth: string;
  fatherNames: string;
  motherNames: string;
  nativeTown: string;
  nativePoliticalWard: string;
  nativePollingUnit: string;
  village: string;
  communityHead: string;
  communityHeadContact: string;
  currentAddress: string;
  nin: string;
}

export interface ApplicationFormValues extends ApplicationTextFields {
  /** Only a newly picked file; an already-uploaded one is in `SavedFiles`. */
  passport: File | null;
  docFromCommunityHead: File | null;
}

/** URLs of files already stored on the backend for this application. */
export interface SavedFiles {
  passport: string | null;
  docFromCommunityHead: string | null;
}

export type FormErrors = Partial<Record<keyof ApplicationFormValues, string>>;

export const MAX_FILE_BYTES = 3 * 1024 * 1024;

export const EMPTY_FORM: ApplicationFormValues = {
  fullNames: "",
  dateOfBirth: "",
  fatherNames: "",
  motherNames: "",
  nativeTown: "",
  nativePoliticalWard: "",
  nativePollingUnit: "",
  village: "",
  communityHead: "",
  communityHeadContact: "",
  currentAddress: "",
  nin: "",
  passport: null,
  docFromCommunityHead: null,
};

export const NO_SAVED_FILES: SavedFiles = { passport: null, docFromCommunityHead: null };

/** Simple text inputs, in display order. */
export const TEXT_FIELDS: ReadonlyArray<{
  name: Exclude<keyof ApplicationTextFields, "dateOfBirth" | "fullNames" | "currentAddress">;
  label: string;
  placeholder: string;
  required?: boolean;
  inputMode?: "numeric" | "tel" | "text";
}> = [
  { name: "fatherNames", label: "Father's Name", placeholder: "Doe Monk", required: true },
  { name: "motherNames", label: "Mother's Name", placeholder: "Doe Mara", required: true },
  { name: "nativeTown", label: "Native Town", placeholder: "Akute", required: true },
  { name: "nativePoliticalWard", label: "Native Political Ward", placeholder: "Akute Central Ward", required: true },
  { name: "nativePollingUnit", label: "Native Polling Unit", placeholder: "Enter your native polling unit", required: true },
  { name: "village", label: "Village", placeholder: "Akute Village", required: true },
  { name: "communityHead", label: "Community Head", placeholder: "Mr Ajayi Isaac", required: true },
  {
    name: "communityHeadContact",
    label: "Community Head Contact",
    placeholder: "e.g. 08012345678 or +2348012345678",
    required: true,
    inputMode: "tel",
  },
  { name: "nin", label: "NIN (optional)", placeholder: "28392938921", inputMode: "numeric" },
];

/** Characters each field accepts while typing (others are ignored). */
export const INPUT_FILTERS: Partial<Record<keyof ApplicationTextFields, RegExp>> = {
  nin: /^\d*$/,
  nativePollingUnit: /^[a-zA-Z0-9]*$/,
};

/** Maps an application returned by the backend onto the form. */
export const applicationToForm = (app: Application): ApplicationFormValues => ({
  ...EMPTY_FORM,
  fullNames: app.fullNames ?? "",
  dateOfBirth: app.dateOfBirth ? app.dateOfBirth.slice(0, 10) : "",
  fatherNames: app.fatherNames ?? "",
  motherNames: app.motherNames ?? "",
  nativeTown: app.nativeTown ?? "",
  nativePoliticalWard: app.nativePoliticalWard ?? "",
  nativePollingUnit: app.nativePollingUnit ?? "",
  village: app.village ?? "",
  communityHead: app.communityHead ?? "",
  communityHeadContact: app.communityHeadContact ?? "",
  currentAddress: app.currentAddress ?? "",
  nin: app.nin ?? "",
});

/** What is sent to the backend: text trimmed, phone in the local 080… form. */
export const toApplicationInput = (values: ApplicationFormValues): ApplicationInput => {
  const trimmed = Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, typeof value === "string" ? value.trim() : value])
  ) as unknown as ApplicationFormValues;
  return { ...trimmed, communityHeadContact: rules.toLocalPhone(trimmed.communityHeadContact) };
};

/** Comparable fingerprint of the form, used to skip no-op updates. */
export const snapshotOf = (values: ApplicationFormValues): string =>
  JSON.stringify(
    Object.entries(values).map(([key, value]) => [
      key,
      value instanceof File ? `file:${value.name}:${value.size}:${value.lastModified}` : value,
    ])
  );

const textSchema = z.object({
  fullNames: rules.fullName("Full name"),
  dateOfBirth: z
    .string()
    .min(1, "Date of birth is required.")
    .refine((value) => !Number.isNaN(Date.parse(value)), "Enter a valid date.")
    .refine((value) => new Date(value) <= new Date(), "Date of birth cannot be in the future.")
    .refine((value) => new Date(value).getFullYear() >= 1900, "Enter a date after 1900."),
  fatherNames: rules.fullName("Father's name"),
  motherNames: rules.fullName("Mother's name"),
  nativeTown: rules.required("Native town", 100),
  nativePoliticalWard: rules.required("Native political ward", 100),
  nativePollingUnit: rules.required("Native polling unit", 50),
  village: rules.required("Village", 100),
  communityHead: rules.fullName("Community head"),
  communityHeadContact: rules.phone,
  currentAddress: rules.required("Current address", 250).pipe(
    z.string().min(5, "Enter your full address.")
  ),
  nin: rules.nin,
});

export const validateApplication = (values: ApplicationFormValues, saved: SavedFiles): FormErrors => {
  const errors = rules.fieldErrors(textSchema, values) as FormErrors;
  if (!values.passport && !saved.passport) errors.passport = "Passport photograph is required.";
  return errors;
};

/** The applicant confirms this before paying or resubmitting. */
export const DECLARATION =
  "I declare that the information I have provided in this application is true, complete and correct to the best of my knowledge. I understand that giving false information may lead to the rejection of this application or the revocation of any certificate issued, and may attract legal penalties.";
