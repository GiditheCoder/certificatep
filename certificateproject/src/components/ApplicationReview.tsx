import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { FileText, Loader2, Pencil } from "lucide-react";
import { isEditableApplication, useApplication, useResubmitApplication } from "@/api/applications";
import { getErrorMessage } from "@/lib/http";
import StaffLayout from "@/components/staff/StaffLayout";
import { ALERT_ERROR, BUTTON_PRIMARY, CARD } from "@/components/staff/styles";
import { LoadingState } from "@/components/staff/ui";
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
      <StaffLayout title="Review your application" back={{ to: "/dashboard", label: "Back to dashboard" }} width="narrow">
        <div className="space-y-4">
          <p className={ALERT_ERROR} role="alert">
            {getErrorMessage(error, "Could not load your application. Please try again.")}
          </p>
          <Link to="/dashboard" className={BUTTON_PRIMARY}>
            Go to dashboard
          </Link>
        </div>
      </StaffLayout>
    );
  }

  if (isLoading || !application) {
    return (
      <StaffLayout title="Review your application" width="narrow">
        <div className={CARD}>
          <LoadingState label="Loading your application…" />
        </div>
      </StaffLayout>
    );
  }

  return (
    <StaffLayout
      title="Review your application"
      description={
        resubmitting
          ? "Your changes have been saved. Check every detail, then confirm the declaration to resubmit."
          : editable
            ? "Your application has been saved. Check every detail, then confirm the declaration to pay."
            : "This application has already been paid for."
      }
      back={editable ? { to: editHref, label: "Back to form" } : { to: "/dashboard", label: "Back to dashboard" }}
      width="narrow"
    >
        <div className={`${CARD} p-4 sm:p-8`}>
          <ApplicationSteps current={2} />

          <div className="mb-6 flex items-center gap-4 rounded-2xl bg-gray-50/80 p-4 ring-1 ring-inset ring-gray-200/70">
            {application.passport ? (
              <img src={application.passport} alt="Passport" className="h-20 w-20 rounded-2xl object-cover shadow-sm ring-2 ring-white sm:h-24 sm:w-24" />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gray-100 text-xs text-gray-500 sm:h-24 sm:w-24">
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
              <dl className="divide-y divide-gray-100 rounded-xl border border-gray-200/80">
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
                className={`mt-6 flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                  declared ? "border-green-500 bg-green-50/70 ring-4 ring-green-500/10" : "border-gray-200 hover:bg-gray-50"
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
                className={`${BUTTON_PRIMARY} mt-6 w-full py-3`}
              >
                {resubmit.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {resubmitting ? "Resubmit for review" : "Continue to payment"}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className={`${BUTTON_PRIMARY} mt-6 w-full py-3`}
            >
              Go to dashboard
            </button>
          )}
        </div>

      <PaymentMethodModal
        open={paymentOpen && editable && !resubmitting}
        applicationId={id}
        onClose={() => setPaymentOpen(false)}
      />
    </StaffLayout>
  );
};

export default ApplicationReview;
