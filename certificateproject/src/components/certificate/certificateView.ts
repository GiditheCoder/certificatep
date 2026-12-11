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

export const CERTIFICATE_DATE = "8th day of October, 2026";
export const ORGANIZATION_LOCATION = "Owode Egba, Ogun State, Nigeria";
const DEFAULT_LGA = "Abeokuta South";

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
    lgaName: titleCase(signingLga || DEFAULT_LGA),
    approvedBy: source.approvedBy ?? app?.approvedBy ?? null,
  };
};

/** Makes relative image paths absolute so the PDF renderer can fetch them. */
export const resolveImageSource = (source: string | null | undefined): string | null => {
  if (!source) return null;
  if (/^(https?:|data:|blob:)/i.test(source)) return source;
  return `${window.location.origin}/${source.replace(/^\/+/, "")}`;
};

/**
 * The URL encoded in the certificate's QR code: only the holder's name and the certificate number.
 * The /cert-validation page reads them from the link without calling the API, so scanning shows
 * who the certificate belongs to but not its details (those are what verification is paid for).
 */
export const createValidationUrl = (fullNames: string, certificateRef: string | null) => {
  const params = new URLSearchParams({ name: fullNames });
  if (certificateRef) params.set("certificateNumber", certificateRef);
  return `${window.location.origin}/cert-validation?${params.toString()}`;
};

// Previously the QR code carried the certificate hash and the approver's details, and the
// /cert-validation page checked the hash with the API:
// export const createValidationUrl = (hash: string, approvedBy: ApprovedBy | null) => {
//   const params = new URLSearchParams({ hash });
//   if (approvedBy?.firstName) params.set("approvedByFirstName", approvedBy.firstName);
//   if (approvedBy?.lastName) params.set("approvedByLastName", approvedBy.lastName);
//   if (approvedBy?.lga) params.set("approvedByLga", approvedBy.lga);
//   return `${window.location.origin}/cert-validation?${params.toString()}`;
// };
