import { createElement } from "react";
import type { Signatory } from "@/types/api";
import { createValidationUrl, type CertificateView } from "./certificateView";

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

  const qrCode = await QRCode.toDataURL(createValidationUrl(view.hash, view.approvedBy), { margin: 1, width: 256 });
  // react-pdf types its argument as <Document> itself; the template renders one.
  const element = createElement(CertificatePdf, { view, signatory, qrCode }) as unknown as Parameters<typeof pdf>[0];
  const blob = await pdf(element).toBlob();

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${view.fullNames === "N/A" ? "certificate" : view.fullNames}.pdf`;
  link.click();
  // Give the browser a moment to start the download before releasing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
