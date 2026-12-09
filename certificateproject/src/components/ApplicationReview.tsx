import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { ArrowLeft, FileText, Loader2, Pencil } from "lucide-react";
import Bg from "../images/Bg.png";
import { isEditableApplication, useApplication, useResubmitApplication } from "@/api/applications";
import { getErrorMessage } from "@/lib/http";
import ApplicantHeader from "@/components/layout/ApplicantHeader";
import ApplicationSteps from "./application/ApplicationSteps";
import PaymentMethodModal from "./application/PaymentMethodModal";
import type { Application } from "@/types/api";

type Row = readonly [label: string, value: string | null | undefined];

const formatDate = (value: string | undefined) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
};

const buildSections = (app: Application): Array<{ title: string; rows: Row[] }> => [
  {
    title: "Personal details",
    rows: [
      ["Full name", app.fullNames],
      ["Date of birth", formatDate(app.dateOfBirth)],
      ["NIN", app.nin],
      ["Current address", app.currentAddress],
    ],
  },
  {
    title: "Origin",
    rows: [
      ["State of origin", app.stateOfOrigin],
      ["LGA of origin", app.lga],
      ["Native town", app.nativeTown],
      ["Native political ward", app.nativePoliticalWard],
      ["Native polling unit", app.nativePollingUnit],
      ["Village", app.village],
    ],
  },
  {
    title: "Family & community",
    rows: [
      ["Father's name", app.fatherNames],
      ["Mother's name", app.motherNames],
      ["Community head", app.communityHead],
      ["Community head contact", app.communityHeadContact],
    ],
  },
];

const DECLARATION =
  "I declare that the information I have provided in this application is true, complete and correct to the best of my knowledge. I understand that giving false information may lead to the rejection of this application or the revocation of any certificate issued, and may attract legal penalties.";

/**
 * Step 2: shows the application exactly as the backend saved it, asks for the
 * declaration, then opens the payment-method modal (step 3).
 */
const ApplicationReview = () => {
  const navigate = useNavigate();
  const { id = "" } = useParams();
  const { data: application, error, isLoading } = useApplication(id);
  const [declared, setDeclared] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const sections = useMemo(() => (application ? buildSections(application) : []), [application]);
  const resubmit = useResubmitApplication();
  const editable = application ? isEditableApplication(application) : false;
  /** A rejected application is already paid for: it goes back for review instead of to payment. */
  const resubmitting = application?.status === "rejected";
  const editHref = `/application?id=${encodeURIComponent(id)}`;

  const handleContinue = () => {
    if (!declared) {
      toast.error("Please tick the declaration to continue.");
      return;
    }
    if (resubmitting) {
      resubmit.mutate(id, {
        onSuccess: () => {
          toast.success("Application resubmitted for review.");
          navigate("/dashboard");
        },
        onError: (resubmitError) =>
          toast.error(getErrorMessage(resubmitError, "Could not resubmit your application. Please try again.")),
      });
      return;
    }
    setPaymentOpen(true);
  };

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="text-gray-700" role="alert">
          {getErrorMessage(error, "Could not load your application. Please try again.")}
        </p>
        <Link to="/dashboard" className="rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800">
          Go to dashboard
        </Link>
      </div>
    );
  }

  if (isLoading || !application) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status">
        <Loader2 className="h-8 w-8 animate-spin text-green-700" aria-label="Loading your application" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat bg-fixed" style={{ backgroundImage: `url(${Bg})` }}>
      <ApplicantHeader />

      {editable && (
        <Link
          to={editHref}
          className="mx-auto mt-6 flex w-fit items-center justify-center gap-2 text-gray-600 transition-colors hover:text-gray-900 sm:ml-6"
        >
          <ArrowLeft className="h-5 w-5" />
          <span className="text-sm font-medium">Back to form</span>
        </Link>
      )}

      <div className="mx-auto max-w-2xl px-4 py-8">
        <div className="rounded-xl bg-white p-6 shadow-md sm:p-8">
          <ApplicationSteps current={2} />

          <div className="mb-6 text-center">
            <h1 className="mb-2 text-2xl font-bold text-gray-900">Review your application</h1>
            <p className="text-sm font-medium text-gray-600">
              {resubmitting
                ? "Your changes have been saved. Check every detail, then confirm the declaration to resubmit."
                : editable
                  ? "Your application has been saved. Check every detail, then confirm the declaration to pay."
                  : "This application has already been paid for."}
            </p>
          </div>

          <div className="mb-6 flex items-center gap-4 rounded-lg border border-gray-200 p-4">
            {application.passport ? (
              <img src={application.passport} alt="Passport" className="h-24 w-24 rounded-lg border object-cover" />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-500">
                No photo
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm text-gray-500">Passport photograph</p>
              <p className="truncate font-semibold text-gray-900">{application.fullNames}</p>
              {application.docFromCommunityHead && (
                <a
                  href={application.docFromCommunityHead}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 flex items-center gap-1 text-xs font-medium text-green-700 underline"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  Community head document
                </a>
              )}
            </div>
          </div>

          {sections.map((section) => (
            <section key={section.title} className="mb-5" aria-labelledby={`section-${section.title}`}>
              <div className="mb-2 flex items-center justify-between">
                <h2 id={`section-${section.title}`} className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                  {section.title}
                </h2>
                {editable && (
                  <Link
                    to={editHref}
                    className="flex items-center gap-1 text-xs font-medium text-green-700 hover:underline"
                    aria-label={`Edit ${section.title.toLowerCase()}`}
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" /> Edit
                  </Link>
                )}
              </div>
              <dl className="divide-y divide-gray-100 rounded-lg border border-gray-200">
                {section.rows
                  .filter(([, value]) => value != null && String(value).trim() !== "")
                  .map(([label, value]) => (
                    <div key={label} className="grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-3">
                      <dt className="text-sm text-gray-500">{label}</dt>
                      <dd className="break-words text-sm font-medium text-gray-900 sm:col-span-2">{value}</dd>
                    </div>
                  ))}
              </dl>
            </section>
          ))}

          {editable ? (
            <>
              <label
                className={`mt-6 flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${
                  declared ? "border-green-700 bg-green-50" : "border-gray-200"
                }`}
              >
                <input
                  type="checkbox"
                  checked={declared}
                  onChange={(event) => setDeclared(event.target.checked)}
                  className="mt-1 h-4 w-4 accent-green-700"
                />
                <span className="text-sm text-gray-700">{DECLARATION}</span>
              </label>

              <button
                type="button"
                onClick={handleContinue}
                disabled={!declared || resubmit.isPending}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-green-700 py-3 font-semibold text-white transition-colors hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-green-500"
              >
                {resubmit.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {resubmitting ? "Resubmit for review" : "Continue to payment"}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="mt-6 w-full rounded-lg bg-green-700 py-3 font-semibold text-white hover:bg-green-800"
            >
              Go to dashboard
            </button>
          )}
        </div>
      </div>

      <PaymentMethodModal
        open={paymentOpen && editable && !resubmitting}
        applicationId={id}
        onClose={() => setPaymentOpen(false)}
      />
    </div>
  );
};

export default ApplicationReview;
