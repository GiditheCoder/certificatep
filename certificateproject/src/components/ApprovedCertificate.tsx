import { useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { ArrowLeft, Download, Loader2, ShieldCheck } from "lucide-react";
import { useCertificate } from "@/api/certificates";
import { useSignatory } from "@/api/signatory";
import { useUser } from "@/context/userContext";
import { getErrorMessage, toApiError } from "@/lib/http";
import CertificateShell from "./certificate/CertificateShell";
import CertificateDocument from "./certificate/CertificateDocument";
import { downloadCertificatePdf } from "./certificate/downloadCertificatePdf";
import { toCertificateView, type CertificateSource } from "./certificate/certificateView";

interface CertificateRouteState {
  certificate?: CertificateSource;
  certificateHash?: string;
}

/**
 * An approved certificate, for its holder (from the dashboard) or for staff.
 * The dashboard passes the certificate in route state; otherwise it is fetched by id.
 */
const ApprovedCertificate = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useUser();
  const passed = (useLocation().state as CertificateRouteState | null) ?? {};

  const fetched = useCertificate(passed.certificate ? undefined : id);
  const source: CertificateSource | undefined = passed.certificate ?? fetched.data;
  const view = useMemo(
    () => (source ? toCertificateView(source, passed.certificateHash ?? id) : null),
    [source, passed.certificateHash, id]
  );
  const { data: signatory, isError: signatoryFailed } = useSignatory(view?.signingLga ?? undefined);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (!view) return;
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

  if (fetched.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 text-gray-700 px-4 text-center" role="status">
        <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-lg font-semibold">Loading certificate data...</p>
      </div>
    );
  }

  if (!view) {
    const status = fetched.error ? toApiError(fetched.error).status : undefined;
    const message =
      status === 404
        ? "Certificate not found."
        : getErrorMessage(fetched.error, "Failed to load certificate. Please try again.");
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 text-gray-700 px-4 text-center">
        <div className="text-red-500 text-6xl mb-4" aria-hidden="true">
          ⚠️
        </div>
        <h1 className="text-lg font-semibold mb-2">Failed to load certificate</h1>
        <p className="text-sm text-gray-500 mb-4" role="alert">
          {message}
        </p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="bg-[#11860F] text-white px-6 py-2 rounded-md hover:bg-[#0a5608] transition"
        >
          Go back
        </button>
      </div>
    );
  }

  return (
    <CertificateShell
      warnOnSmallScreens
      headerAside={
        user && (
          <>
            <p className="font-semibold text-[#1d3023]">{`${user.firstName ?? ""} ${user.lastName ?? ""}`}</p>
            {"position" in user && user.position && (
              <p className="text-[#718078] font-medium text-xs">{String(user.position)}</p>
            )}
          </>
        )
      }
    >
      <div className="w-full max-w-5xl">
        {signatoryFailed && (
          <p className="mb-3 rounded-md border border-yellow-300 bg-yellow-50 px-4 py-2 text-sm text-yellow-800" role="status">
            Signature details could not be loaded, so the signatures are missing below.
          </p>
        )}
        <CertificateDocument view={view} signatory={signatory} />
      </div>

      <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6 w-full sm:w-auto justify-center px-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center justify-center gap-2 border border-[#11860f] bg-white text-[#11860f] font-semibold px-5 py-3 rounded-lg hover:bg-[#f1f8f2] transition text-sm w-full sm:w-auto"
        >
          <ArrowLeft size={16} /> Back
        </button>
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex items-center justify-center gap-2 bg-[#11860f] font-semibold text-white px-5 py-3 rounded-lg hover:bg-[#0a5608] transition text-sm shadow-sm w-full sm:w-auto disabled:opacity-60"
        >
          {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          {downloading ? "Generating PDF..." : "Download certificate"}
        </button>
      </div>

      <p className="mt-4 inline-flex items-center gap-2 text-xs text-[#55705c]">
        <ShieldCheck size={15} aria-hidden="true" /> Digitally issued and ready for verification
      </p>
    </CertificateShell>
  );
};

export default ApprovedCertificate;
