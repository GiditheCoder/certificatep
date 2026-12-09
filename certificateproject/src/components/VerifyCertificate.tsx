import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Download, Loader2, ShieldCheck } from "lucide-react";
import StateLogo from "@/images/owode.jpeg";
import {
  useNullifyVerification,
  useVerifyCertificateCode,
  useVerifyCertificateHash,
} from "@/api/certificates";
import { useSignatory } from "@/api/signatory";
import { getErrorMessage } from "@/lib/http";
import Toaster from "@/components/ui/Toaster";
import CertificateShell from "./certificate/CertificateShell";
import CertificateDocument from "./certificate/CertificateDocument";
import { downloadCertificatePdf } from "./certificate/downloadCertificatePdf";
import { toCertificateView } from "./certificate/certificateView";

/**
 * Public certificate verification, by one-time code (typed in) or by the hash
 * from a QR code (?hash=...). A code is used up once it has been checked.
 */
const VerifyCertificate = () => {
  const navigate = useNavigate();
  const hash = useSearchParams()[0].get("hash") ?? undefined;
  const [code, setCode] = useState("");
  const [downloading, setDownloading] = useState(false);

  const byHash = useVerifyCertificateHash(hash);
  const byCode = useVerifyCertificateCode();
  const { mutate: nullify } = useNullifyVerification();

  const certificate = byCode.data ?? byHash.data;
  const view = useMemo(() => (certificate ? toCertificateView(certificate) : null), [certificate]);
  const { data: signatory, isError: signatoryFailed } = useSignatory(view?.signingLga ?? undefined);

  useEffect(() => {
    if (byHash.isError) toast.error(getErrorMessage(byHash.error, "Certificate verification failed."));
  }, [byHash.isError, byHash.error]);

  // A typed-in code is single-use: release it once the certificate is shown.
  const verifiedRef = byCode.data?.certificateRef;
  useEffect(() => {
    if (!verifiedRef) return undefined;
    const timer = window.setTimeout(() => nullify(verifiedRef), 1000);
    return () => window.clearTimeout(timer);
  }, [verifiedRef, nullify]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      toast.error("Enter a verification code");
      return;
    }
    byCode.mutate(trimmed, {
      onSuccess: () => toast.success("Certificate verified successfully!"),
      onError: (error) =>
        toast.error(getErrorMessage(error, "Failed to verify certificate. Please check your code.")),
    });
  };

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

  if (byHash.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 text-gray-700 px-4 text-center" role="status">
        <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-lg font-semibold">Verifying certificate...</p>
      </div>
    );
  }

  if (view) {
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
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-lg border border-[#11860f] bg-white px-5 py-3 text-sm font-semibold text-[#11860f] transition hover:bg-[#f1f8f2]"
          >
            &larr; Back
          </button>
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
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#edf3ef] text-[#19221d]">
      <header className="flex w-full items-center justify-between border-b border-[#d5e1d8] bg-[#f8fbf8]/95 px-4 py-3 backdrop-blur sm:px-8">
        <div className="flex items-center gap-2 sm:gap-3">
          <img src={StateLogo} alt="Ogun State logo" className="h-8 w-8 rounded-full sm:h-10 sm:w-10" />
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#55705c] sm:text-xs">Digital certificate</p>
            <p className="text-sm font-bold text-[#1d3023] sm:text-base">Obafemi Owode Local Government</p>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-md border-[3px] border-[#11860f] bg-white p-1 shadow-[0_18px_50px_rgba(28,61,38,0.14)]">
          <form onSubmit={handleSubmit} className="p-6 text-center sm:p-8" noValidate>
            <img src={StateLogo} alt="" aria-hidden="true" className="mx-auto h-20 w-20 object-contain" />
            <h1 className="mt-4 flex items-center justify-center gap-2 text-2xl font-bold text-[#1d3023]">
              <ShieldCheck className="text-[#11860f]" aria-hidden="true" />
              Verify Certificate
            </h1>
            <p className="mt-2 text-sm text-[#55705c]">Enter the certificate verification code to check its authenticity.</p>
            {byHash.isError && (
              <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                The certificate from this link could not be verified. You can enter a verification code instead.
              </p>
            )}

            <div className="mt-6 text-left">
              <label htmlFor="verification-code" className="sr-only">
                Verification code
              </label>
              <input
                id="verification-code"
                type="text"
                autoComplete="one-time-code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="Enter verification code here"
                className="mb-3 w-full rounded-md border border-[#9cb99f] px-3 py-3 font-medium focus:outline-none focus:ring-2 focus:ring-[#11860f]"
              />
              <button
                type="submit"
                disabled={byCode.isPending}
                className="w-full rounded-lg bg-[#11860f] py-3 font-semibold text-white transition hover:bg-[#0a5608] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {byCode.isPending ? "Verifying..." : "Verify Certificate"}
              </button>
            </div>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="mt-4 text-sm font-medium text-[#55705c] hover:text-[#11860f]"
            >
              &larr; Go Back
            </button>
          </form>
        </div>
      </main>
      <Toaster />
    </div>
  );
};

export default VerifyCertificate;
