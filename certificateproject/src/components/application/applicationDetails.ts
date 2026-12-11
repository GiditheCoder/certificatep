import type { Application } from "@/types/api";

export type DetailRow = readonly [label: string, value: string | null | undefined];
export interface DetailSection {
  title: string;
  rows: DetailRow[];
}

const formatDate = (value: string | undefined) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
};

/**
 * An application's details, grouped as on the form. Applications made before the form changed
 * used other fields (native town, polling unit, community head…); those are shown when present.
 * Empty rows are dropped.
 */
export const applicationDetails = (app: Application): DetailSection[] => {
  const sections: DetailSection[] = [
    {
      title: "About the applicant",
      rows: [
        ["Name of applicant", app.fullNames],
        ["Place of origin", app.placeOfOrigin ?? app.nativeTown],
        ["Home address", app.homeAddress ?? app.currentAddress],
        ["Present place of residence", app.residentialAddress],
        ["Date of birth", formatDate(app.dateOfBirth)],
        ["Place of birth", app.placeOfBirth],
      ],
    },
    {
      title: "Parents",
      rows: [
        ["Name of father", app.fatherName ?? app.fatherNames],
        ["Father's home address", app.fatherHomeAddress],
        ["Name of mother", app.motherName ?? app.motherNames],
        ["Mother's home address", app.motherHomeAddress],
        ["Mother's maiden name", app.motherMaidenName],
      ],
    },
    {
      title: "Contact and purpose",
      rows: [
        ["Purpose", app.purpose],
        ["Telephone number", app.phone],
        ["Father's phone number", app.fatherPhone],
      ],
    },
    {
      title: "Other details",
      rows: [
        ["NIN", app.nin],
        ["Village", app.village],
        ["Native political ward", app.nativePoliticalWard],
        ["Native polling unit", app.nativePollingUnit],
        ["Community head", app.communityHead],
        ["Community head's contact", app.communityHeadContact],
      ],
    },
  ];
  return sections
    .map((section) => ({
      ...section,
      rows: section.rows.filter(([, value]) => value != null && String(value).trim() !== ""),
    }))
    .filter((section) => section.rows.length > 0);
};
