import { useEffect, useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { ShieldCheck } from "lucide-react";
import StateLogo from "@/images/owode.jpeg";
import { useNullifyVerification, useVerifyCertificateCode } from "@/api/certificates";
import { getErrorMessage } from "@/lib/http";
import VerifiedCertificateView from "./certificate/VerifiedCertificateView";

/**
 * Public certificate verification by one-time code. A code is used up once it
 * has been checked. QR links (?hash=...) are answered by the QR check page.
 */
const VerifyCertificate = () => {
  const { search } = useLocation();
  return new URLSearchParams(search).has("hash") ? <Navigate to={`/cert-validation${search}`} replace /> : <CodeCheck />;
};

const CodeCheck = () => {
  const navigate = useNavigate();
  const [code, setCode] = useState("");

  const byCode = useVerifyCertificateCode();
  const { mutate: nullify } = useNullifyVerification();

  const certificate = byCode.data;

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


  if (certificate) return <VerifiedCertificateView certificate={certificate} onBack={() => navigate(-1)} />;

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
    </div>
  );
};

export default VerifyCertificate;
