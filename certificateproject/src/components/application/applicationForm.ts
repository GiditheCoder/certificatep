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

export const toApplicationInput = (values: ApplicationFormValues): ApplicationInput => values;

/** Comparable fingerprint of the form, used to skip no-op updates. */
export const snapshotOf = (values: ApplicationFormValues): string =>
  JSON.stringify(
    Object.entries(values).map(([key, value]) => [
      key,
      value instanceof File ? `file:${value.name}:${value.size}:${value.lastModified}` : value,
    ])
  );

export const validateApplication = (values: ApplicationFormValues, saved: SavedFiles): FormErrors => {
  const errors: FormErrors = {};
  const required: Array<keyof ApplicationTextFields> = [
    "fullNames",
    "dateOfBirth",
    "fatherNames",
    "motherNames",
    "nativeTown",
    "nativePoliticalWard",
    "nativePollingUnit",
    "village",
    "communityHead",
    "communityHeadContact",
    "currentAddress",
  ];
  required.forEach((field) => {
    if (!values[field].trim()) errors[field] = "Required";
  });

  if (values.communityHeadContact.trim() && !/^[\d+\s-]+$/.test(values.communityHeadContact)) {
    errors.communityHeadContact = "Invalid contact format";
  }
  if (values.nin.trim() && !/^\d{11}$/.test(values.nin)) {
    errors.nin = "NIN must be exactly 11 digits";
  }
  if (!values.passport && !saved.passport) errors.passport = "Required";
  return errors;
};
