import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Download, Loader2, ShieldCheck } from "lucide-react";
import { useSignatory } from "@/api/signatory";
import type { VerifiedCertificate } from "@/types/api";
import CertificateShell from "./CertificateShell";
import CertificateDocument from "./CertificateDocument";
import { downloadCertificatePdf } from "./downloadCertificatePdf";
import { toCertificateView } from "./certificateView";

interface VerifiedCertificateViewProps {
  certificate: VerifiedCertificate;
  /** Shows a Back button when given. */
  onBack?: () => void;
}

/** A publicly verified certificate, as issued, with a PDF download. */
const VerifiedCertificateView = ({ certificate, onBack }: VerifiedCertificateViewProps) => {
  const [downloading, setDownloading] = useState(false);
  const view = useMemo(() => toCertificateView(certificate), [certificate]);
  const { data: signatory, isError: signatoryFailed } = useSignatory(view.signingLga ?? undefined);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadCertificatePdf(view, signatory);
      toast.success("PDF downloaded successfully!");
    } catch {
      toast.error("Failed to generate PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <CertificateShell
      warnOnSmallScreens
      headerAside={
        <>
          <p className="font-semibold text-[#1d3023]">Verified Certificate</p>
          <p className="text-[#718078] font-medium text-xs">Public Verification</p>
        </>
      }
    >
      <div className="w-full max-w-5xl my-4">
        <p className="flex items-center justify-center gap-2 rounded-md border border-green-600 bg-green-50 px-4 py-2 text-center text-sm font-semibold text-green-800 sm:text-base" role="status">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          This certificate is publicly verified and authentic.
        </p>
        {signatoryFailed && (
          <p className="mt-3 rounded-md border border-yellow-300 bg-yellow-50 px-4 py-2 text-sm text-yellow-800">
            Signature details could not be loaded, so the signatures are missing below.
          </p>
        )}
      </div>
      <div className="w-full max-w-5xl">
        <CertificateDocument view={view} signatory={signatory} />
      </div>

      <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6 w-full sm:w-auto justify-center px-4">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-[#11860f] bg-white px-5 py-3 text-sm font-semibold text-[#11860f] transition hover:bg-[#f1f8f2]"
          >
            &larr; Back
          </button>
        )}
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#11860f] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0a5608] disabled:opacity-60 sm:w-auto sm:text-base"
        >
          {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          {downloading ? "Generating PDF..." : "Download Certificate"}
        </button>
      </div>
    </CertificateShell>
  );
};

export default VerifiedCertificateView;
