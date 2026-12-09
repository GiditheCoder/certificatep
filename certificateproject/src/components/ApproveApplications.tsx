import { useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { CheckCircle2, ExternalLink, FileText, Loader2, PenLine, ShieldCheck, XCircle } from "lucide-react";
import { MIN_REJECTION_REASON, useAdminApplication, useReviewApplication } from "@/api/admin";
import { useSignatory } from "@/api/signatory";
import { API_BASE_URL } from "@/config/env";
import { useUser } from "@/context/userContext";
import { getErrorMessage } from "@/lib/http";
import { getRole } from "@/lib/session";
import type { Application } from "@/types/api";
import StatusBadge from "@/components/admin/StatusBadge";
import StaffLayout from "@/components/staff/StaffLayout";
import {
  ALERT_ERROR,
  ALERT_WARNING,
  BUTTON_DANGER,
  BUTTON_DANGER_OUTLINE,
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
  CARD,
  FIELD_ERROR,
  LABEL,
  MODAL_BACKDROP,
  MODAL_PANEL,
  inputClass,
} from "@/components/staff/styles";
import { Avatar, LoadingState } from "@/components/staff/ui";

const MIN_REASON = MIN_REJECTION_REASON;

const fileUrl = (path: string | undefined) => {
  if (!path) return null;
  return /^(https?:|data:|blob:)/i.test(path) ? path : `${API_BASE_URL}/${path.replace(/^\/+/, "")}`;
};

const formatDate = (value: string | undefined) =>
  value ? new Date(value).toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" }) : undefined;

const Detail = ({ label, value, code = false }: { label: string; value: string | null | undefined; code?: boolean }) => (
  <div className="min-w-0">
    <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</dt>
    <dd className={`mt-1 break-words text-sm font-medium text-gray-900 ${code ? "font-mono" : "capitalize"}`}>{value || "—"}</dd>
  </div>
);

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-gray-100 px-5 py-5 sm:px-6">
    <h3 className="mb-4 text-sm font-semibold text-gray-900">{title}</h3>
    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">{children}</dl>
  </section>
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

/** One application: an official approves it, or rejects it with a reason. */
const ApproveApplications = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const lga = user && "lga" in user ? String(user.lga ?? "") : "";
  // Super admins can look at any application, but only the LGA's own officials decide on them.
  const superAdmin = getRole(user) === "super_admin";
  const backTo = superAdmin
    ? { to: "/adminspec", label: "Back to overview" }
    : { to: "/officialscreen", label: "Back to applications" };

  // The id is in the URL so the page survives a refresh; the list passes the row along for an instant first paint.
  const [params] = useSearchParams();
  const passed = (useLocation().state as { application?: Application } | null)?.application;
  const id = params.get("id") ?? passed?._id;
  const fetched = useAdminApplication(id);
  const application = fetched.data ?? passed;

  const signature = useSignatureReady(lga);
  const review = useReviewApplication();
  const [confirmingApprove, setConfirmingApprove] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  if (!id) return <Navigate to="/officialscreen" replace />;

  // Pending applications can be approved or rejected; a rejected one can still be approved.
  const reviewable = !superAdmin && (application?.status === "pending" || application?.status === "rejected");
  const wasRejected = application?.status === "rejected";
  const canReview = signature.state === "ready" && reviewable && !review.isPending;

  const submitReview = async (approve: boolean, rejectionReason = "") => {
    try {
      await review.mutateAsync(approve ? { id, approve: true } : { id, approve: false, rejectionReason });
      toast.success(approve ? "Application approved." : "Application rejected.");
      setTimeout(() => navigate(backTo.to), 1200);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, `Failed to ${approve ? "approve" : "reject"} the application. Please try again.`));
      return false;
    }
  };

  const handleApprove = async () => {
    if (await submitReview(true)) setConfirmingApprove(false);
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

  const letterUrl = fileUrl(application?.docFromCommunityHead ?? undefined);

  return (
    <StaffLayout
      title={reviewable ? "Review application" : "Application details"}
      description={
        reviewable
          ? "Check the applicant's details, then approve or reject."
          : application?.status === "approved"
            ? "This application is approved. Its details can no longer be changed."
            : "The applicant's details, as submitted."
      }
      back={backTo}
    >
      {!application ? (
        fetched.isError ? (
          <p role="alert" className={ALERT_ERROR}>
            {getErrorMessage(fetched.error, "Could not load this application.")}
          </p>
        ) : (
          <div className={CARD}>
            <LoadingState label="Loading application…" />
          </div>
        )
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <article className={CARD}>
            <header className="flex flex-col items-center gap-4 px-5 py-6 text-center sm:flex-row sm:px-6 sm:text-left">
              <Avatar src={fileUrl(application.passport)} name={application.fullNames} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Applicant</p>
                <h2 className="mt-1 truncate text-xl font-semibold capitalize text-gray-900">{application.fullNames}</h2>
                <p className="mt-1 text-sm text-gray-500">Submitted {formatDate(application.createdAt)}</p>
                <div className="mt-3">
                  <StatusBadge status={application.status} />
                </div>
              </div>
            </header>

            <Group title="Personal details">
              <Detail label="Date of birth" value={formatDate(application.dateOfBirth)} />
              <Detail label="NIN" value={application.nin} />
              <Detail label="Current address" value={application.currentAddress} />
              <Detail label="Application ID" value={application._id} code />
            </Group>
            <Group title="Origin">
              <Detail label="State of origin" value={application.stateOfOrigin} />
              <Detail label="LGA" value={application.lga} />
              <Detail label="Native town" value={application.nativeTown} />
              <Detail label="Village" value={application.village} />
              <Detail label="Native political ward" value={application.nativePoliticalWard} />
              <Detail label="Native polling unit" value={application.nativePollingUnit} />
              {application.lgaOfResident && <Detail label="LGA of residence" value={application.lgaOfResident} />}
            </Group>
            <Group title="Family & community">
              <Detail label="Father's name" value={application.fatherNames} />
              <Detail label="Mother's name" value={application.motherNames} />
              <Detail label="Community head" value={application.communityHead} />
              <Detail label="Community head's contact" value={application.communityHeadContact} />
            </Group>

            {letterUrl && (
              <section className="border-t border-gray-100 px-5 py-5 sm:px-6">
                <h3 className="mb-3 text-sm font-semibold text-gray-900">Documents</h3>
                <a
                  href={letterUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-3 rounded-xl border border-gray-200 p-3 transition hover:border-green-300 hover:bg-green-50/40"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-600">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="flex-1 text-sm font-medium text-gray-800">Letter from the community head</span>
                  <ExternalLink className="h-4 w-4 text-gray-400 group-hover:text-green-600" aria-hidden="true" />
                </a>
              </section>
            )}
          </article>

          <aside className={`${CARD} p-5 sm:p-6 lg:sticky lg:top-24`}>
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-green-600" aria-hidden="true" />
              <h2 className="text-base font-semibold text-gray-900">Decision</h2>
            </div>

            {reviewable ? (
              <div className="space-y-4">
                {wasRejected && (
                  <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                    <p className="font-semibold">This application was rejected. You can still approve it.</p>
                    <p className="mt-1.5 text-red-800">
                      {application.rejectionReason ? (
                        <>
                          <span className="font-medium">Reason given to the applicant:</span> {application.rejectionReason}
                        </>
                      ) : (
                        "No reason was recorded for this rejection."
                      )}
                    </p>
                  </div>
                )}
                {signature.state === "loading" && (
                  <p role="status" className="flex items-center gap-2 text-sm text-gray-500">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Checking your LGA's signatures…
                  </p>
                )}
                {signature.state === "missing" && (
                  <div role="alert" className={ALERT_WARNING}>
                    <p>Upload your LGA's signatures before you can approve or reject applications.</p>
                    {lga && (
                      <Link
                        to="/signatures"
                        state={{ lga }}
                        className="mt-2 inline-flex items-center gap-1.5 font-semibold text-amber-900 underline-offset-2 hover:underline"
                      >
                        <PenLine className="h-4 w-4" aria-hidden="true" /> Upload signatures
                      </Link>
                    )}
                  </div>
                )}
                {signature.state === "error" && (
                  <div role="alert" className={ALERT_ERROR}>
                    Unable to check your LGA's signatures, so approval and rejection are unavailable.{" "}
                    <button type="button" onClick={signature.retry} className="font-semibold underline">
                      Try again
                    </button>
                  </div>
                )}
                {signature.state === "ready" && (
                  <p className="text-sm text-gray-500">
                    {wasRejected
                      ? "Approving issues the certificate with your LGA's signatures."
                      : "Approving issues the certificate with your LGA's signatures. Rejecting sends the applicant your reason."}
                  </p>
                )}

                <div className="flex flex-col gap-2.5 pt-1">
                  <button type="button" onClick={() => setConfirmingApprove(true)} disabled={!canReview} className={BUTTON_PRIMARY}>
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Approve application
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
                      className={BUTTON_DANGER_OUTLINE}
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <StatusBadge status={application.status} />
                <p className="rounded-xl bg-gray-50 p-3 text-gray-600">
                  {application.status === "approved"
                    ? "Approved. The certificate has been issued, and the application can no longer be changed."
                    : application.status === "rejected"
                      ? "Rejected."
                      : application.status === "pending_payment"
                        ? "The applicant hasn't paid yet."
                        : "Waiting for review."}
                  {superAdmin && application.status !== "approved" && " Only the LGA's officials can approve or reject it."}
                </p>
                {application.status === "rejected" && (
                  <p className="rounded-xl bg-red-50 p-3 text-red-700">
                    <span className="font-medium">Reason given to the applicant:</span>{" "}
                    {application.rejectionReason || "No reason was recorded."}
                  </p>
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      {confirmingApprove && application && (
        <div className={MODAL_BACKDROP}>
          <div role="dialog" aria-modal="true" aria-labelledby="approve-title" className={MODAL_PANEL}>
            <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-600 ring-1 ring-inset ring-green-600/10">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 id="approve-title" className="text-lg font-semibold text-gray-900">
              Approve this application?
            </h2>
            <p className="mt-1.5 text-sm text-gray-500">
              {wasRejected ? "This application was rejected before. " : ""}A certificate will be issued to{" "}
              <strong className="font-semibold capitalize text-gray-800">{application.fullNames}</strong>.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmingApprove(false)}
                disabled={review.isPending}
                className={BUTTON_SECONDARY}
              >
                Cancel
              </button>
              <button type="button" onClick={handleApprove} disabled={review.isPending} className={BUTTON_PRIMARY}>
                {review.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Approve
              </button>
            </div>
          </div>
        </div>
      )}

      {rejecting && (
        <div className={MODAL_BACKDROP}>
          <form
            onSubmit={handleReject}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-title"
            className={MODAL_PANEL}
            noValidate
          >
            <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
              <XCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 id="reject-title" className="text-lg font-semibold text-gray-900">
              Reject application
            </h2>
            <p className="mt-1.5 text-sm text-gray-500">The applicant will see this reason and can fix their application.</p>
            <label htmlFor="rejection-reason" className={`${LABEL} mt-5`}>
              Reason for rejection
            </label>
            <textarea
              id="rejection-reason"
              rows={4}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={review.isPending}
              aria-invalid={Boolean(reasonError) || undefined}
              placeholder="e.g. The passport photograph is not clear."
              className={inputClass(Boolean(reasonError))}
            />
            {reasonError && <p className={FIELD_ERROR}>{reasonError}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setRejecting(false)} disabled={review.isPending} className={BUTTON_SECONDARY}>
                Cancel
              </button>
              <button type="submit" disabled={review.isPending} className={BUTTON_DANGER}>
                {review.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Reject application
              </button>
            </div>
          </form>
        </div>
      )}
    </StaffLayout>
  );
};

export default ApproveApplications;
