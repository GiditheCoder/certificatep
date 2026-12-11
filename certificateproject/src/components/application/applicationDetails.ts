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

/** An application's details, grouped as on the form. Empty rows (unused optional fields) are dropped. */
export const applicationDetails = (app: Application): DetailSection[] => {
  const sections: DetailSection[] = [
    {
      title: "About the applicant",
      rows: [
        ["Name of applicant", app.fullNames],
        ["Place of origin", app.placeOfOrigin],
        ["Home address", app.homeAddress],
        ["Present place of residence", app.residentialAddress],
        ["Date of birth", formatDate(app.dateOfBirth)],
        ["Place of birth", app.placeOfBirth],
      ],
    },
    {
      title: "Parents",
      rows: [
        ["Name of father", app.fatherName],
        ["Father's home address", app.fatherHomeAddress],
        ["Name of mother", app.motherName],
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
      title: "Community head",
      rows: [
        ["Name of community head", app.communityHeadName],
        ["Community head's phone number", app.communityHeadContact],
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
