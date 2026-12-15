import type { Application, ApprovedBy, Certificate } from "@/types/api";

/** Everything the on-screen and PDF certificate need, flattened from the API data. */
export interface CertificateView {
  fullNames: string;
  /** Where the holder lives: present residence, else home address. */
  residence: string;
  passport: string | null;
  placeOfOrigin: string;
  certificateRef: string | null;
  /** Hash encoded in the QR code; the /cert-validation page checks it. */
  hash: string;
  /** LGA whose signatory signs the certificate (origin LGA, or residence LGA for non-Ogun indigenes). */
  signingLga: string | null;
  /** Title-cased LGA name printed on the certificate. */
  lgaName: string;
  approvedBy: ApprovedBy | null;
  /** Approval date as written on the certificate, e.g. "13th day of December, 2026". */
  issuedOn: string;
}

/**
 * Certificate data as the screens receive it: the certificate with its
 * `application` nested, or (from the dashboard) application fields merged on top.
 */
export type CertificateSource = Partial<Omit<Certificate, "application">> &
  Partial<Application> & {
    application?: Partial<Application> & { approvedBy?: ApprovedBy };
    approvedBy?: ApprovedBy;
    hash?: string;
  };

const ordinal = (day: number) => {
  const tens = day % 100;
  if (tens >= 11 && tens <= 13) return `${day}th`;
  return `${day}${({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[day % 10] ?? "th"}`;
};

/** "13th day of December, 2026", in Nigerian time. */
export const formatIssueDate = (iso: string | undefined) => {
  const date = iso ? new Date(iso) : new Date();
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).formatToParts(Number.isNaN(date.getTime()) ? new Date() : date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${ordinal(Number(part("day")))} day of ${part("month")}, ${part("year")}`;
};
export const ORGANIZATION_LOCATION = "Owode Egba, Ogun State, Nigeria";
/** This portal issues for Obafemi-Owode; written as on the certificate. */
const HOME_LGA = "Obafemi-Owode";
const HOME_LGA_PATTERN = /^obafemi[\s-]*owode$/i;

const titleCase = (value: string) =>
  value
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");

export const toCertificateView = (source: CertificateSource, fallbackHash = ""): CertificateView => {
  const app: CertificateSource["application"] = source.application ?? source;
  const pick = <K extends keyof Application>(key: K) => (source[key] ?? app?.[key]) as Application[K] | undefined;

  const stateOfOrigin = pick("stateOfOrigin");
  const signingLga =
    (stateOfOrigin?.trim().toLowerCase() === "ogun" ? pick("lga") : pick("lgaOfResident")) || null;

  return {
    fullNames: pick("fullNames") || "N/A",
    residence: pick("residentialAddress") || pick("homeAddress") || "N/A",
    passport: pick("passport") || null,
    placeOfOrigin: pick("placeOfOrigin") || "N/A",
    certificateRef: source.certificateRef ?? null,
    hash: source.certificateHash || source.hash || fallbackHash || source._id || "certificate",
    signingLga,
    lgaName: !signingLga || HOME_LGA_PATTERN.test(signingLga.trim()) ? HOME_LGA : titleCase(signingLga),
    approvedBy: source.approvedBy ?? app?.approvedBy ?? null,
    // The certificate record is created when the application is approved.
    issuedOn: formatIssueDate(source.application ? source.createdAt : (source.createdAt ?? app?.updatedAt)),
  };
};

/** Makes relative image paths absolute so the PDF renderer can fetch them. */
export const resolveImageSource = (source: string | null | undefined): string | null => {
  if (!source) return null;
  if (/^(https?:|data:|blob:)/i.test(source)) return source;
  return `${window.location.origin}/${source.replace(/^\/+/, "")}`;
};

/** The URL encoded in the certificate's QR code. */
export const createValidationUrl = (hash: string, approvedBy: ApprovedBy | null) => {
  const params = new URLSearchParams({ hash });
  if (approvedBy?.firstName) params.set("approvedByFirstName", approvedBy.firstName);
  if (approvedBy?.lastName) params.set("approvedByLastName", approvedBy.lastName);
  if (approvedBy?.lga) params.set("approvedByLga", approvedBy.lga);
  return `${window.location.origin}/cert-validation?${params.toString()}`;
};
