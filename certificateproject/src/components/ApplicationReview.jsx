import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, FileText, Loader2, Pencil } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Bg from "../images/Bg.png";
import StateLogo from "../images/owode.jpeg";
import ApplicationSteps from "./application/ApplicationSteps";
import PaymentMethodModal from "./application/PaymentMethodModal";
import { getApplication, getErrorMessage } from "../lib/applicationApi";

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
};

const buildSections = (data) => {
  const isOgun = data.stateOfOrigin?.toLowerCase() === "ogun";
  return [
    {
      title: "Personal details",
      rows: [
        ["Full name", data.fullNames],
        ["Date of birth", formatDate(data.dateOfBirth)],
        ["NIN", data.nin],
        ["Current address", data.currentAddress],
      ],
    },
    {
      title: "Origin",
      rows: [
        ["State of origin", data.stateOfOrigin],
        ["LGA of origin", data.lga],
        ...(!isOgun
          ? [
              ["Resident of Ogun State", data.isResidentOfOgun === true ? "Yes" : data.isResidentOfOgun === false ? "No" : ""],
              ["LGA of residence", data.lgaOfResident],
            ]
          : []),
        ["Native town", data.nativeTown],
        ["Native political ward", data.nativePoliticalWard],
        ["Native polling unit", data.nativePollingUnit],
        ["Village", data.village],
      ],
    },
    {
      title: "Family & community",
      rows: [
        ["Father's name", data.fatherNames],
        ["Mother's name", data.motherNames],
        ["Community head", data.communityHead],
        ["Community head contact", data.communityHeadContact],
      ],
    },
  ];
};

/**
 * Step 2: shows the application exactly as the backend saved it, asks for the
 * declaration, then opens the payment-method modal (step 3).
 */
const ApplicationReview = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [declared, setDeclared] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("token") || !localStorage.getItem("user")) {
      navigate("/login");
      return undefined;
    }
    let active = true;
    getApplication(id)
      .then((app) => active && setApplication(app))
      .catch((error) => {
        if (active) setLoadError(getErrorMessage(error, "Could not load your application. Please try again."));
      });
    return () => {
      active = false;
    };
  }, [id, navigate]);

  const sections = useMemo(() => (application ? buildSections(application) : []), [application]);
  const editable = application?.status === "pending_payment";
  const editHref = `/application?id=${encodeURIComponent(id)}`;

  const handleContinue = () => {
    if (!declared) {
      toast.error("Please tick the declaration to continue.");
      return;
    }
    setPaymentOpen(true);
  };

  if (loadError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="text-gray-700">{loadError}</p>
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800"
        >
          Go to dashboard
        </button>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-green-700" aria-label="Loading" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cover bg-center" style={{ backgroundImage: `url(${Bg})` }}>
      <header className="flex items-center gap-3 bg-white px-6 py-4 shadow-sm sm:px-8">
        <img src={StateLogo} alt="State Logo" className="h-10 w-10" />
        <h1 className="text-base font-semibold text-[#475467] sm:text-lg">Obafemi Owode Local Government</h1>
      </header>

      {editable && (
        <button
          type="button"
          onClick={() => navigate(editHref)}
          className="mx-auto mt-6 flex items-center justify-center gap-2 text-gray-600 transition-colors hover:text-gray-900 sm:ml-6"
        >
          <ArrowLeft className="h-5 w-5" />
          <span className="text-sm font-medium">Back to form</span>
        </button>
      )}

      <div className="mx-auto max-w-2xl px-4 py-8">
        <div className="rounded-xl bg-white p-6 shadow-md sm:p-8">
          <ApplicationSteps current={2} />

          <div className="mb-6 text-center">
            <h2 className="mb-2 text-2xl font-bold text-gray-900">Review your application</h2>
            <p className="text-sm font-medium text-gray-600">
              {editable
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
            <section key={section.title} className="mb-5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">{section.title}</h3>
                {editable && (
                  <button
                    type="button"
                    onClick={() => navigate(editHref)}
                    className="flex items-center gap-1 text-xs font-medium text-green-700 hover:underline"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" /> Edit
                  </button>
                )}
              </div>
              <dl className="divide-y divide-gray-100 rounded-lg border border-gray-200">
                {section.rows
                  .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== "")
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
                <span className="text-sm text-gray-700">
                  I declare that the information I have provided in this application is true, complete and correct
                  to the best of my knowledge. I understand that giving false information may lead to the rejection
                  of this application or the revocation of any certificate issued, and may attract legal penalties.
                </span>
              </label>

              <button
                type="button"
                onClick={handleContinue}
                disabled={!declared}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-green-700 py-3 font-semibold text-white transition-colors hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-green-500"
              >
                Continue to payment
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
        open={paymentOpen && editable}
        applicationId={id}
        onClose={() => setPaymentOpen(false)}
      />

      <ToastContainer position="top-center" autoClose={3000} theme="colored" />
    </div>
  );
};

export default ApplicationReview;
