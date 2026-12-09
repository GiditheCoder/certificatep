import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { ArrowLeft, Check, Clock, Loader2, LogOut, X } from "lucide-react";
import StateLogo from "../images/owode.jpeg";
import { useAdminApplication, useReviewApplication } from "@/api/admin";
import { useSignatory } from "@/api/signatory";
import { API_BASE_URL } from "@/config/env";
import { useUser } from "@/context/userContext";
import { useSignOut } from "@/hooks/useSignOut";
import { getErrorMessage } from "@/lib/http";
import type { Application, ApplicationStatus } from "@/types/api";

const MIN_REASON = 10;

const passportUrl = (passport: string | undefined) => {
  if (!passport) return null;
  return /^(https?:|data:|blob:)/i.test(passport) ? passport : `${API_BASE_URL}/${passport.replace(/^\/+/, "")}`;
};

const formatDate = (value: string | undefined) =>
  value ? new Date(value).toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" }) : "N/A";

const STATUS_STYLE: Partial<Record<ApplicationStatus, { className: string; Icon: typeof Clock; label: string }>> = {
  approved: { className: "text-green-600", Icon: Check, label: "Approved" },
  rejected: { className: "text-red-600", Icon: X, label: "Rejected" },
  pending: { className: "text-yellow-600", Icon: Clock, label: "Pending" },
};

const Detail = ({ label, value }: { label: string; value: string | null | undefined }) => (
  <div>
    <dt className="text-sm text-gray-500 mb-1 font-medium">{label}</dt>
    <dd className="text-base font-medium text-gray-900 break-words">{value || "N/A"}</dd>
  </div>
);

/** Signature check: approving prints the LGA chairman's and secretary's signatures, so one must exist. */
const useSignatureReady = (lga: string) => {
  const signatory = useSignatory(lga || undefined);
  if (!lga) return { state: "missing" as const, retry: () => undefined };
  if (signatory.isLoading) return { state: "loading" as const, retry: () => undefined };
  if (signatory.isError) return { state: "error" as const, retry: () => void signatory.refetch() };
  const ready = Boolean(signatory.data?.chairmanSignature || signatory.data?.secretarySignature);
  return { state: ready ? ("ready" as const) : ("missing" as const), retry: () => undefined };
};

/** One pending application: an official approves it or rejects it with a reason. */
const ApproveApplications = () => {
  const navigate = useNavigate();
  const signOut = useSignOut();
  const { user } = useUser();
  const lga = user && "lga" in user ? String(user.lga ?? "") : "";

  // The id is in the URL so the page survives a refresh; the list passes the row along for an instant first paint.
  const [params] = useSearchParams();
  const passed = (useLocation().state as { application?: Application } | null)?.application;
  const id = params.get("id") ?? passed?._id;
  const fetched = useAdminApplication(id);
  const application = fetched.data ?? passed;

  const signature = useSignatureReady(lga);
  const review = useReviewApplication();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  if (!id) return <Navigate to="/officialscreen" replace />;

  // Pending applications can be approved or rejected; a rejected one can still be approved.
  const reviewable = application?.status === "pending" || application?.status === "rejected";
  const wasRejected = application?.status === "rejected";
  const canReview = signature.state === "ready" && reviewable && !review.isPending;

  const submitReview = async (approve: boolean, rejectionReason = "") => {
    try {
      await review.mutateAsync(approve ? { id, approve: true } : { id, approve: false, rejectionReason });
      toast.success(approve ? "Application approved." : "Application rejected.");
      setTimeout(() => navigate("/officialscreen"), 1200);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, `Failed to ${approve ? "approve" : "reject"} the application. Please try again.`));
      return false;
    }
  };

  const handleApprove = () => {
    if (!application) return;
    const question = wasRejected
      ? `Approve the previously rejected application from ${application.fullNames}? A certificate will be issued.`
      : `Approve the application from ${application.fullNames}? A certificate will be issued.`;
    if (!window.confirm(question)) return;
    void submitReview(true);
  };

  const handleReject = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < MIN_REASON) {
      setReasonError(`Give the applicant a reason of at least ${MIN_REASON} characters.`);
      return;
    }
    setReasonError("");
    if (await submitReview(false, trimmed)) setRejecting(false);
  };

  const status = application ? STATUS_STYLE[application.status] : undefined;
  const photo = passportUrl(application?.passport);

  return (
    <div className="min-h-screen bg-white p-6 text-gray-900">
      <header className="flex justify-between items-center border-b border-gray-200 pb-3 mb-6">
        <div className="flex items-center space-x-2">
          <img src={StateLogo} alt="" className="w-8 h-8 rounded-full" />
          <span className="text-base sm:text-lg font-semibold text-[#475467]">Obafemi Owode Local Government</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {user && (
            <div className="hidden sm:block text-right">
              <p className="font-semibold">{`${user.firstName ?? ""} ${user.lastName ?? ""}`}</p>
              {"position" in user && <p className="text-gray-400 font-medium text-xs">{String(user.position ?? "")}</p>}
            </div>
          )}
          <button type="button" onClick={signOut} aria-label="Sign out" className="text-gray-600 hover:text-[#11860F]">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-2 sm:px-6 py-8">
        <Link to="/officialscreen" className="mb-6 inline-flex items-center gap-2 text-gray-600 hover:text-gray-900">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span className="text-sm font-medium">Back to Applications</span>
        </Link>

        {!application ? (
          fetched.isError ? (
            <p role="alert" className="rounded-md bg-red-50 p-4 text-sm text-red-700">
              {getErrorMessage(fetched.error, "Could not load this application.")}
            </p>
          ) : (
            <p role="status" className="flex items-center gap-2 text-gray-600">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading application...
            </p>
          )
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 sm:p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-semibold text-gray-900 mb-1">Application Details</h1>
              <p className="text-sm text-gray-500 font-medium">Review and take action</p>
            </div>

            {reviewable && signature.state === "loading" && (
              <p role="status" className="mb-6 text-sm text-gray-600">
                Checking your LGA signature...
              </p>
            )}
            {reviewable && signature.state === "missing" && (
              <div role="alert" className="mb-6 rounded-md bg-amber-50 p-3 text-sm text-amber-800">
                Upload your LGA's signatures before you can approve or reject applications.{" "}
                {lga && (
                  <Link to="/signatures" state={{ lga }} className="font-semibold underline">
                    Upload signatures
                  </Link>
                )}
              </div>
            )}
            {reviewable && signature.state === "error" && (
              <div role="alert" className="mb-6 rounded-md bg-red-50 p-3 text-sm text-red-700">
                Unable to check your LGA signature, so approval and rejection are unavailable.{" "}
                <button type="button" onClick={signature.retry} className="font-semibold underline">
                  Try again
                </button>
              </div>
            )}

            <div className="mb-6 flex flex-col items-center gap-4 sm:flex-row">
              <div className="w-24 h-24 shrink-0 rounded-full overflow-hidden border border-gray-200 bg-gray-50 flex items-center justify-center">
                {photo ? (
                  <img src={photo} alt={`Passport photo of ${application.fullNames}`} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xs text-gray-400">No image</span>
                )}
              </div>
              <div className="text-center sm:text-left">
                <p className="text-sm text-gray-500 font-medium">Name</p>
                <h2 className="text-xl font-semibold text-gray-900">{application.fullNames}</h2>
                {status && (
                  <p className={`mt-1 flex items-center justify-center gap-1 text-sm font-semibold sm:justify-start ${status.className}`}>
                    <status.Icon className="w-4 h-4" aria-hidden="true" /> {status.label}
                  </p>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-6 mb-8">
              <Detail label="Application ID" value={application._id} />
              <Detail label="Date submitted" value={formatDate(application.createdAt)} />
              <Detail label="Date of birth" value={formatDate(application.dateOfBirth)} />
              <Detail label="NIN" value={application.nin} />
              <Detail label="State of origin" value={application.stateOfOrigin} />
              <Detail label="LGA" value={application.lga} />
              <Detail label="Native town" value={application.nativeTown} />
              <Detail label="Village" value={application.village} />
              <Detail label="Native political ward" value={application.nativePoliticalWard} />
              <Detail label="Native polling unit" value={application.nativePollingUnit} />
              <Detail label="Father's name" value={application.fatherNames} />
              <Detail label="Mother's name" value={application.motherNames} />
              <Detail label="Community head" value={application.communityHead} />
              <Detail label="Community head's contact" value={application.communityHeadContact} />
              <Detail label="Current address" value={application.currentAddress} />
              {application.lgaOfResident && <Detail label="LGA of residence" value={application.lgaOfResident} />}
            </dl>

            {application.docFromCommunityHead && (
              <p className="mb-8">
                <a
                  href={passportUrl(application.docFromCommunityHead) ?? undefined}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-green-700 underline"
                >
                  View the community head's letter
                </a>
              </p>
            )}

            {reviewable ? (
              <div className="flex flex-col gap-3">
                {wasRejected && (
                  <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                    This application was rejected
                    {application.rejectionReason ? ` (reason: ${application.rejectionReason})` : ""}. You can still
                    approve it.
                  </p>
                )}
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={handleApprove}
                    disabled={!canReview}
                    className="flex items-center justify-center gap-2 rounded-md bg-green-700 px-6 py-2.5 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                  >
                    {review.isPending && !rejecting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    Approve
                  </button>
                  {!wasRejected && (
                    <button
                      type="button"
                      onClick={() => {
                        setRejecting(true);
                        setReason("");
                        setReasonError("");
                      }}
                      disabled={!canReview}
                      className="rounded-md border border-red-300 px-6 py-2.5 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <p className="rounded-md bg-gray-50 p-3 text-sm text-gray-600">
                This application has already been {application.status.replace("_", " ")}.
                {application.rejectionReason && <> Reason: {application.rejectionReason}</>}
              </p>
            )}
          </div>
        )}
      </div>

      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleReject}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-title"
            className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
            noValidate
          >
            <h2 id="reject-title" className="text-xl font-semibold text-gray-900">
              Reject application
            </h2>
            <p className="mt-1 text-sm text-gray-600">The applicant will see this reason.</p>
            <label htmlFor="rejection-reason" className="mt-4 block text-sm font-semibold text-gray-700">
              Reason for rejection
            </label>
            <textarea
              id="rejection-reason"
              rows={4}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={review.isPending}
              aria-invalid={Boolean(reasonError) || undefined}
              className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            {reasonError && <p className="mt-1 text-sm text-red-600">{reasonError}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRejecting(false)}
                disabled={review.isPending}
                className="rounded-md border border-gray-300 px-4 py-2 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={review.isPending}
                className="flex items-center gap-2 rounded-md bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {review.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Reject application
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ApproveApplications;
