import { Link, useSearchParams } from "react-router-dom";
import { Award, CircleAlert } from "lucide-react";
import StateLogo from "@/images/owode.jpeg";

/**
 * Landing page of the QR code printed on a certificate. The link carries only the holder's name
 * and the certificate number, read here without calling the API: scanning shows who the
 * certificate belongs to, while its full details stay behind the paid verification.
 */
const CertValidation = () => {
  const [searchParams] = useSearchParams();
  const name = searchParams.get("name")?.trim() ?? "";
  const certificateNumber = searchParams.get("certificateNumber")?.trim() ?? "";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f4f8f5] px-5 py-12">
      {/* Soft green glow and a faint ring pattern behind the message. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(22,163,74,0.16),transparent_60%),radial-gradient(ellipse_at_bottom,rgba(202,138,4,0.10),transparent_55%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[46rem] w-[46rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-green-700/10 [box-shadow:0_0_0_3rem_rgba(21,128,61,0.03),0_0_0_7rem_rgba(21,128,61,0.02)]"
      />

      <section className="relative w-full max-w-3xl text-center" aria-live="polite">
        <img
          src={StateLogo}
          alt="Obafemi Owode Local Government"
          className="mx-auto h-20 w-20 rounded-full object-cover shadow-lg ring-4 ring-white sm:h-24 sm:w-24"
        />
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.3em] text-green-800/80 sm:text-sm">
          Obafemi Owode Local Government · Ogun State
        </p>

        {name ? (
          <>
            <div className="mx-auto mt-10 flex items-center justify-center gap-4" aria-hidden="true">
              <span className="h-px w-12 bg-gradient-to-r from-transparent to-amber-500 sm:w-20" />
              <Award className="h-7 w-7 text-amber-500" />
              <span className="h-px w-12 bg-gradient-to-l from-transparent to-amber-500 sm:w-20" />
            </div>
            <h1 className="mt-6">
              <span className="block text-3xl font-extrabold tracking-tight text-green-700 sm:text-5xl">Congratulations!</span>
              <span className="mt-6 block text-lg font-medium text-gray-600 sm:text-2xl">This certificate belongs to</span>
              <span className="mt-4 block break-words font-serif text-4xl font-bold leading-tight text-gray-900 sm:text-6xl">
                {name}
              </span>
            </h1>
            {certificateNumber && (
              <p className="mt-8 flex flex-col items-center gap-3 text-base text-gray-600 sm:text-lg">
                with certificate number
                <span className="rounded-2xl border border-amber-300/70 bg-white/80 px-6 py-3 font-mono text-xl font-bold tracking-wider text-gray-900 shadow-sm sm:text-2xl">
                  {certificateNumber}
                </span>
              </p>
            )}
            <p className="mx-auto mt-12 max-w-md text-sm text-gray-500">
              Need the full certificate details?{" "}
              <Link to="/certificate-verify" className="font-semibold text-green-700 underline underline-offset-2 hover:text-green-800">
                Verify this certificate
              </Link>{" "}
              with its verification code.
            </p>
          </>
        ) : (
          <div className="mx-auto mt-10 max-w-md rounded-2xl bg-white p-8 shadow-lg">
            <CircleAlert className="mx-auto h-10 w-10 text-red-600" aria-hidden="true" />
            <h1 className="mt-4 text-2xl font-bold text-gray-900">This link is incomplete</h1>
            <p className="mt-2 text-gray-600" role="alert">
              Scan the QR code on the certificate again, or{" "}
              <Link to="/certificate-verify" className="font-semibold text-green-700 underline">
                verify the certificate
              </Link>{" "}
              with its verification code.
            </p>
          </div>
        )}
      </section>
    </main>
  );
};

export default CertValidation;

// The page used to check the certificate with the API and show its verification details.
// Kept for reference:
//
// import { useSearchParams } from "react-router-dom";
// import { CheckCircle2, CircleAlert, LoaderCircle, ShieldCheck } from "lucide-react";
// import { useVerifyCertificateHash } from "@/api/certificates";
// import { getErrorMessage } from "@/lib/http";
//
// /** Landing page of the QR code printed on a certificate: confirms the certificate is genuine. */
// const CertValidation = () => {
//   const [searchParams] = useSearchParams();
//   const hash = searchParams.get("hash") ?? undefined;
//   const { data: certificate, error, isLoading } = useVerifyCertificateHash(hash);
//
//   const status = !hash || error ? "error" : isLoading || !certificate ? "loading" : "success";
//   const message = !hash ? "No certificate hash was provided." : getErrorMessage(error, "This certificate could not be verified.");
//
//   // The QR link carries the approver's details; fall back to what the backend returns.
//   const approvedBy = certificate?.approvedBy ?? certificate?.application.approvedBy;
//   const approverName = [
//     searchParams.get("approvedByFirstName") ?? approvedBy?.firstName,
//     searchParams.get("approvedByLastName") ?? approvedBy?.lastName,
//   ]
//     .filter(Boolean)
//     .join(" ");
//   const approverLga = searchParams.get("approvedByLga") ?? approvedBy?.lga ?? "";
//
//   return (
//     <main className="min-h-screen bg-[#edf3ef] flex items-center justify-center px-4 py-10">
//       <section className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow-lg" aria-live="polite">
//         <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100" aria-hidden="true">
//           {status === "loading" && <LoaderCircle className="h-8 w-8 animate-spin text-green-700" />}
//           {status === "success" && <CheckCircle2 className="h-8 w-8 text-green-700" />}
//           {status === "error" && <CircleAlert className="h-8 w-8 text-red-600" />}
//         </div>
//
//         {status === "loading" && (
//           <>
//             <h1 className="text-2xl font-bold text-gray-900">Verifying certificate</h1>
//             <p className="mt-2 text-gray-600">Please wait while we confirm this certificate.</p>
//           </>
//         )}
//
//         {status === "success" && (
//           <>
//             <p className="mb-3 flex items-center justify-center gap-2 font-semibold text-green-700">
//               <ShieldCheck className="h-5 w-5" aria-hidden="true" />
//               Certificate verified
//             </p>
//             <h1 className="text-2xl font-bold text-gray-900">Valid Certificate</h1>
//             <p className="mt-3 text-gray-600">
//               This certificate has been successfully verified by Obafemi Owode Local Government.
//             </p>
//             {certificate?.application.fullNames && (
//               <p className="mt-5 border-t border-gray-200 pt-4 font-semibold text-gray-900">
//                 {certificate.application.fullNames}
//               </p>
//             )}
//             <p className="mt-4 text-sm text-gray-600">
//               <span className="font-semibold text-gray-900">Approved by: </span>
//               {approverName || "Approver details unavailable"}
//             </p>
//             <p className="mt-1 text-sm text-gray-600">
//               <span className="font-semibold text-gray-900">LGA: </span>
//               {approverLga || "Unavailable"}
//             </p>
//           </>
//         )}
//
//         {status === "error" && (
//           <>
//             <h1 className="text-2xl font-bold text-gray-900">Verification failed</h1>
//             <p className="mt-3 text-gray-600" role="alert">
//               {message}
//             </p>
//           </>
//         )}
//       </section>
//     </main>
//   );
// };
//
// export default CertValidation;
