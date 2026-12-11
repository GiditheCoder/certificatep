import { createElement } from "react";
import type { Signatory } from "@/types/api";
import { createValidationUrl, type CertificateView } from "./certificateView";

/**
 * "Jane Doe Certificate_Of_Origin.pdf": the holder's name in title case (names are stored as typed,
 * often lower case), without characters that file systems reject.
 */
export const certificateFileName = (fullNames: string | null | undefined) => {
  const name = (fullNames === "N/A" ? "" : (fullNames ?? ""))
    .replace(/[\\/:*?"<>|]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
  return `${name ? `${name} ` : ""}Certificate_Of_Origin.pdf`;
};

/**
 * Renders the certificate to PDF and downloads it. The PDF renderer, QR library
 * and template are loaded on demand, so they are not part of the main bundle.
 */
export const downloadCertificatePdf = async (view: CertificateView, signatory: Signatory | null | undefined) => {
  const [{ pdf }, { default: QRCode }, { default: CertificatePdf }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("qrcode"),
    import("./CertificatePdf"),
  ]);

  const qrCode = await QRCode.toDataURL(createValidationUrl(view.fullNames, view.certificateRef), { margin: 1, width: 256 });
  // react-pdf types its argument as <Document> itself; the template renders one.
  const element = createElement(CertificatePdf, { view, signatory, qrCode }) as unknown as Parameters<typeof pdf>[0];
  const blob = await pdf(element).toBlob();

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = certificateFileName(view.fullNames);
  link.click();
  // Give the browser a moment to start the download before releasing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
