import { useSearchParams } from "react-router-dom";
import { CheckCircle2, CircleAlert, LoaderCircle, ShieldCheck } from "lucide-react";
import { useVerifyCertificateHash } from "@/api/certificates";
import { getErrorMessage } from "@/lib/http";
import VerifiedCertificateView from "./certificate/VerifiedCertificateView";

/**
 * Landing page of the QR code printed on a certificate: confirms it is genuine and
 * shows the certificate as issued (or a short confirmation if the backend sends none).
 */
const CertValidation = () => {
  const [searchParams] = useSearchParams();
  const hash = searchParams.get("hash") ?? undefined;
  const { data: check, error, isLoading } = useVerifyCertificateHash(hash);

  const status =
    !hash || error || check?.certificateValid === false ? "error" : isLoading || !check ? "loading" : "success";
  const message = !hash
    ? "No certificate hash was provided."
    : error
      ? getErrorMessage(error, "This certificate could not be verified.")
      : "This certificate is not valid.";

  // The backend only confirms validity; the approver's details come from the QR link itself.
  const approverName = [searchParams.get("approvedByFirstName"), searchParams.get("approvedByLastName")]
    .filter(Boolean)
    .join(" ");
  const approverLga = searchParams.get("approvedByLga") ?? "";

  if (status === "success" && check?.certificate) return <VerifiedCertificateView certificate={check.certificate} />;

  return (
    <main className="min-h-screen bg-[#edf3ef] flex items-center justify-center px-4 py-10">
      <section className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow-lg" aria-live="polite">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100" aria-hidden="true">
          {status === "loading" && <LoaderCircle className="h-8 w-8 animate-spin text-green-700" />}
          {status === "success" && <CheckCircle2 className="h-8 w-8 text-green-700" />}
          {status === "error" && <CircleAlert className="h-8 w-8 text-red-600" />}
        </div>

        {status === "loading" && (
          <>
            <h1 className="text-2xl font-bold text-gray-900">Verifying certificate</h1>
            <p className="mt-2 text-gray-600">Please wait while we confirm this certificate.</p>
          </>
        )}

        {status === "success" && (
          <>
            <p className="mb-3 flex items-center justify-center gap-2 font-semibold text-green-700">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              Certificate verified
            </p>
            <h1 className="text-2xl font-bold text-gray-900">Valid Certificate</h1>
            <p className="mt-3 text-gray-600">
              This certificate has been successfully verified by Obafemi Owode Local Government.
            </p>
            <p className="mt-5 border-t border-gray-200 pt-4 text-sm text-gray-600">
              <span className="font-semibold text-gray-900">Approved by: </span>
              {approverName || "Approver details unavailable"}
            </p>
            <p className="mt-1 text-sm text-gray-600">
              <span className="font-semibold text-gray-900">LGA: </span>
              {approverLga || "Unavailable"}
            </p>
          </>
        )}

        {status === "error" && (
          <>
            <h1 className="text-2xl font-bold text-gray-900">Verification failed</h1>
            <p className="mt-3 text-gray-600" role="alert">
              {message}
            </p>
          </>
        )}
      </section>
    </main>
  );
};

export default CertValidation;
