import { useState, type SyntheticEvent } from "react";
import QRCode from "react-qr-code";
import StateLogo from "@/images/owode.jpeg";
import Borderside from "@/images/border.png";
import type { Signatory } from "@/types/api";
import {
  CERTIFICATE_DATE,
  ORGANIZATION_LOCATION,
  createValidationUrl,
  resolveImageSource,
  type CertificateView,
} from "./certificateView";

const CORNER_BASE =
  "pointer-events-none absolute z-0 h-32 w-24 object-contain sm:h-44 sm:w-32 md:h-52 md:w-36";
const CORNERS = [
  "-left-5 -top-8 rotate-90 sm:-left-7 sm:-top-10",
  "-right-5 -top-8 rotate-180 sm:-right-7 sm:-top-10",
  "-bottom-8 -left-5 sm:-bottom-10 sm:-left-7",
  "-bottom-8 -right-5 rotate-[270deg] sm:-bottom-10 sm:-right-7",
];

const Photo = ({ src }: { src: string | null }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-400 text-xs">No Photo</div>;
  }
  return (
    <img
      src={src}
      className="w-full h-full object-cover"
      alt="Applicant"
      onError={(event: SyntheticEvent<HTMLImageElement>) => {
        event.currentTarget.onerror = null;
        setFailed(true);
      }}
    />
  );
};

const SignatureLine = ({ src, title }: { src: string | undefined; title: string }) => (
  <div className="flex-1 text-center w-full sm:min-w-0">
    {src && <img src={src} className="mx-auto mb-2 h-16 w-28 object-contain md:w-32" alt={`${title} signature`} />}
    <div className="border-t border-[#26332a] pt-2">
      <p className="font-semibold text-xs uppercase tracking-wider text-[#55705c]">{title}</p>
    </div>
  </div>
);

interface CertificateDocumentProps {
  view: CertificateView;
  signatory: Signatory | null | undefined;
}

/** On-screen Certificate of Origin (the PDF version is CertificatePdf). */
const CertificateDocument = ({ view, signatory }: CertificateDocumentProps) => {
  const watermark = view.lgaName.toUpperCase();
  const repeats = Math.max(12, Math.ceil(180 / view.lgaName.length));

  return (
    <article
      className="relative bg-white border-[3px] border-[#11860f] p-1 shadow-[0_18px_50px_rgba(28,61,38,0.14)]"
      aria-label={`Certificate of Origin for ${view.fullNames}`}
    >
      <div className="relative p-5 sm:p-9 md:p-12 overflow-hidden">
        {CORNERS.map((position) => (
          <img key={position} src={Borderside} alt="" aria-hidden="true" className={`${CORNER_BASE} ${position}`} />
        ))}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] flex select-none flex-col justify-around overflow-hidden"
        >
          {Array.from({ length: 20 }, (_, row) => (
            <div
              key={row}
              className="flex w-max flex-nowrap whitespace-nowrap text-[clamp(0.75rem,1.4vw,1.125rem)] font-black tracking-wide text-[#11860f]"
              style={{ opacity: 0.1, transform: `translateX(${row % 2 === 0 ? "-4%" : "-18%"})` }}
            >
              {Array.from({ length: repeats }, (_, index) => (
                <span key={index} className="mr-5">
                  {watermark}
                </span>
              ))}
            </div>
          ))}
        </div>

        <div className="relative z-10">
          <div className="flex flex-col items-center pb-5 text-center">
            <img src={StateLogo} alt="Ogun State seal" className="h-20 w-20 shrink-0 object-contain sm:h-24 sm:w-24" />
            <h1 className="mt-2 w-full text-center text-[clamp(1.05rem,4vw,2rem)] font-black uppercase tracking-[0.03em] leading-tight text-[#111111]">
              {view.lgaName} Local Government
            </h1>
            <p className="mt-1 text-[9px] font-bold uppercase tracking-wide text-[#26332a] sm:text-xs">
              {ORGANIZATION_LOCATION}
            </p>
            {view.certificateRef && (
              <p className="mt-1 text-center text-[8px] font-bold leading-tight text-[#26332a] sm:text-[10px]">
                {view.certificateRef}
              </p>
            )}
            <p className="mt-2 text-[9px] font-bold uppercase text-red-600 sm:text-[10px]">Office of the Chairman</p>
            <div className="mt-3 flex w-full max-w-lg items-center justify-between gap-20 px-4 sm:gap-32">
              <div className="h-24 w-20 shrink-0 border border-[#9cb99f] bg-[#f7faf7] p-1 sm:h-32 sm:w-28">
                <Photo src={resolveImageSource(view.passport)} />
              </div>
              <div className="shrink-0 rounded-lg border border-gray-200 bg-white p-2 shadow-sm">
                <QRCode
                  value={createValidationUrl(view.hash, view.approvedBy)}
                  size={84}
                  title="Scan to validate this certificate"
                />
              </div>
            </div>
          </div>

          <p className="py-4 text-center text-2xl font-serif text-red-600 sm:py-5 sm:text-4xl">Certificate of Origin</p>

          <div className="space-y-2 text-center text-sm font-medium leading-6 text-[#19221d] sm:text-base sm:leading-7">
            <p>This is to certify that from enquiry made</p>
            <p className="text-xl font-bold sm:text-2xl">{view.fullNames},</p>
            <p>whose photograph passport is affixed above and who resides at</p>
            <p className="font-bold underline">{view.currentAddress}</p>
            <p>
              is a native of <strong className="underline">{view.nativeTown}</strong>
              {view.nativePollingUnit && view.nativePoliticalWard ? (
                <>
                  {" "}within Polling Unit <strong className="underline">{view.nativePollingUnit}</strong> of{" "}
                  <strong className="underline">{view.nativePoliticalWard}</strong>
                </>
              ) : null}{" "}
              of
            </p>
            <p>{view.lgaName} Local Government Area of Ogun State, Nigeria.</p>
            <p className="pt-3">
              This Certificate of Origin is issued today under my hand and the public seal of {view.lgaName} Local
              Government at Owode this day {CERTIFICATE_DATE}.
            </p>
          </div>

          <div className="mt-10 mb-8 flex flex-col items-end justify-between gap-8 px-2 sm:mt-12 sm:mb-10 sm:flex-row sm:px-8">
            <SignatureLine src={signatory?.chairmanSignature} title="Executive Chairman" />
            <SignatureLine src={signatory?.secretarySignature} title="Secretary to the Local Government" />
          </div>
        </div>
      </div>
    </article>
  );
};

export default CertificateDocument;
