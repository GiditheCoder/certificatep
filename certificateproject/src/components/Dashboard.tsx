import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Clock3,
  CreditCard,
  Download,
  Eye,
  FilePlus2,
  Files,
  Loader2,
  Pencil,
  ShieldAlert,
  ShieldCheck,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import blob from "../images/blob.png";
import { useMyApplications } from "@/api/applications";
import { certificatesApi } from "@/api/certificates";
import { queryKeys } from "@/api/queryKeys";
import { useUser } from "@/context/userContext";
import StatusBadge from "@/components/admin/StatusBadge";
import StaffLayout from "@/components/staff/StaffLayout";
import { ALERT_ERROR, BUTTON_PRIMARY, BUTTON_SECONDARY, CARD } from "@/components/staff/styles";
import { EmptyState, LoadingState, SegmentedTabs, StatCard } from "@/components/staff/ui";
import type { Application, ApplicationStatus } from "@/types/api";

type Tab = "noapplication" | "pending" | "approved";

const TAB_LABELS: Record<Tab, string> = {
  noapplication: "New Application",
  pending: "Pending",
  approved: "Approved",
};

const formatDate = (value: string | undefined) =>
  value ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";

const STATUS_ICON: Record<ApplicationStatus, { icon: LucideIcon; chip: string }> = {
  pending: { icon: Clock3, chip: "bg-amber-50 text-amber-600 ring-amber-600/15" },
  pending_payment: { icon: CreditCard, chip: "bg-gray-100 text-gray-600 ring-gray-500/15" },
  rejected: { icon: XCircle, chip: "bg-red-50 text-red-600 ring-red-600/15" },
  approved: { icon: Award, chip: "bg-green-50 text-green-700 ring-green-600/15" },
};

const STEPS = ["Fill in your details", "Review and pay", "Get your certificate"] as const;

/** One application in the list: status icon, name, date and a short status line, then actions. */
const ApplicationRow = ({ app, detail, children }: { app: Application; detail: ReactNode; children?: ReactNode }) => {
  const { icon: Icon, chip } = STATUS_ICON[app.status] ?? STATUS_ICON.pending;
  return (
    <li className="flex flex-col gap-4 px-5 py-4 transition hover:bg-gray-50/60 sm:flex-row sm:items-center sm:px-6">
      <div className="flex min-w-0 flex-1 items-start gap-3.5">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${chip}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-semibold capitalize text-gray-900">{app.fullNames || "Certificate of Origin"}</p>
            <StatusBadge status={app.status} />
          </div>
          <div className="mt-0.5 text-sm text-gray-500">{detail}</div>
        </div>
      </div>
      {children && <div className="flex flex-wrap gap-2 sm:justify-end">{children}</div>}
    </li>
  );
};

const Dashboard = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useUser();
  const verified = Boolean(user && "state" in user && user.state === "verified");

  const { data: applications = [], isLoading, isError } = useMyApplications();
  const [selectedTab, setSelectedTab] = useState<Tab | null>(null);
  const [openingCertificateId, setOpeningCertificateId] = useState<string | null>(null);

  // Until the user picks a tab, show "Pending" when there is anything to show.
  const activeTab: Tab = selectedTab ?? (applications.length > 0 ? "pending" : "noapplication");
  const pendingApps = applications.filter(
    (app) => app.status === "pending" || app.status === "rejected" || app.status === "pending_payment"
  );
  const approvedApps = applications.filter((app) => app.status === "approved");

  const handleNewApplication = () => {
    if (!verified) {
      toast.error("User must be verified to start an application");
      return;
    }
    navigate("/application");
  };

  /** Unpaid applications go back to the review page to check details and choose how to pay. */
  /** The review page: pays for an unpaid application, or shows any other one read-only. */
  const openForPayment = (app: Application) => navigate(`/application/${encodeURIComponent(app._id)}/review`);

  const openCertificate = async (app: Application) => {
    setOpeningCertificateId(app._id);
    try {
      const certificate = await queryClient.fetchQuery({
        queryKey: queryKeys.certificates.byApplication(app._id),
        queryFn: () => certificatesApi.getByApplication(app._id),
      });

      if (certificate.isRevoked) {
        toast.error(
          `This certificate has been revoked. Reason: ${certificate.revocationReason || "No reason was provided."}`,
          { autoClose: 10000 }
        );
        return;
      }
      if (!certificate.certificateHash) {
        throw new Error("Certificate hash was not returned by the certificate API");
      }

      navigate(`/certificate/${app._id}`, {
        state: {
          email: user?.email,
          certificate: {
            ...app,
            ...certificate,
            fullNames: certificate.application?.fullNames ?? app.fullNames,
            currentAddress: certificate.application?.currentAddress ?? app.currentAddress,
            dateOfBirth: certificate.application?.dateOfBirth ?? app.dateOfBirth,
          },
          certificateHash: certificate.certificateHash,
        },
      });
    } catch {
      toast.error("Unable to load certificate details. Please try again.");
    } finally {
      setOpeningCertificateId(null);
    }
  };

  const inReview = applications.filter((app) => app.status === "pending").length;
  const needsAction = applications.filter((app) => app.status === "pending_payment" || app.status === "rejected").length;
  const firstName = user?.firstName ? user.firstName.charAt(0).toUpperCase() + user.firstName.slice(1) : "there";

  const newApplicationButton = (
    <button type="button" className={`${BUTTON_PRIMARY} hidden sm:inline-flex`} onClick={handleNewApplication}>
      <FilePlus2 className="h-4 w-4" aria-hidden="true" />
      New application
    </button>
  );

  return (
    <StaffLayout
      title={`Welcome back, ${firstName}!`}
      description="Manage your certificate applications and track their progress."
      actions={newApplicationButton}
    >
      <div className="space-y-5 sm:space-y-6">
        {!verified && (
          <div className={`${CARD} flex flex-col gap-4 border-amber-200 bg-amber-50/60 p-5 sm:flex-row sm:items-center`}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="flex-1">
              <p className="font-semibold text-gray-900">Verify your account</p>
              <p className="text-sm text-gray-600">Confirm your email address before you start an application.</p>
            </div>
            <button type="button" onClick={() => navigate("/request-email-verify")} className={BUTTON_PRIMARY}>
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Verify your account
            </button>
          </div>
        )}

        {isError && (
          <p className={ALERT_ERROR} role="alert">
            We couldn’t load your applications. Please refresh the page.
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
          <StatCard label="Applications" value={applications.length} icon={Files} tone="blue" loading={isLoading} />
          <StatCard label="In review" value={inReview} icon={Clock3} tone="amber" loading={isLoading} />
          <StatCard label="Needs your action" value={needsAction} icon={AlertCircle} tone="red" loading={isLoading} />
          <StatCard label="Certificates" value={approvedApps.length} icon={Award} tone="green" loading={isLoading} />
        </div>

        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-green-600 via-green-700 to-green-800 p-5 text-white shadow-sm sm:p-8">
          <img src={blob} alt="" className="pointer-events-none absolute -right-16 -top-20 w-80 opacity-10" />
          <img src={blob} alt="" className="pointer-events-none absolute -bottom-28 right-40 w-64 rotate-45 opacity-[0.07]" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-semibold tracking-tight sm:text-3xl">Start a New Application</h2>
              <p className="mt-1.5 max-w-xl text-sm text-green-50/90 sm:text-base">
                Apply for your Obafemi Owode Certificate of Origin online, in a few minutes.
              </p>
              <ol className="mt-4 flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-green-50 sm:mt-5 sm:text-sm">
                {STEPS.map((step, index) => (
                  <li key={step} className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-xs font-semibold ring-1 ring-inset ring-white/25">
                      {index + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
            <button
              type="button"
              onClick={handleNewApplication}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-green-800 shadow-sm transition hover:bg-green-50"
            >
              New Application
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        <section className={CARD}>
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-base font-semibold text-gray-900">My applications</h2>
              <p className="mt-0.5 text-sm text-gray-500">Pay, update or download from here.</p>
            </div>
            <SegmentedTabs<Tab>
              label="Applications"
              value={activeTab}
              onChange={setSelectedTab}
              options={[
                { value: "noapplication", label: TAB_LABELS.noapplication },
                { value: "pending", label: TAB_LABELS.pending, count: pendingApps.length },
                { value: "approved", label: TAB_LABELS.approved, count: approvedApps.length },
              ]}
            />
          </header>

          <div role="tabpanel">
            {isLoading ? (
              <LoadingState label="Loading application data…" />
            ) : activeTab === "noapplication" ? (
              <EmptyState
                icon={FilePlus2}
                title={applications.length === 0 ? "No Applications Yet" : "Start another application"}
                description={
                  applications.length === 0
                    ? "You haven’t started any certificate application yet."
                    : "Apply for another Certificate of Origin."
                }
                action={
                  <button type="button" className={BUTTON_PRIMARY} onClick={handleNewApplication}>
                    Start New Application
                  </button>
                }
              />
            ) : activeTab === "pending" ? (
              pendingApps.length === 0 ? (
                <EmptyState icon={Clock3} title="No pending applications" description="Applications you submit show here until they are approved." />
              ) : (
                <ul className="divide-y divide-gray-100">
                  {pendingApps.map((app) => (
                    <ApplicationRow
                      key={app._id}
                      app={app}
                      detail={
                        <>
                          <span>Applied {formatDate(app.createdAt)}</span>
                          {app.status === "pending" && <span> · Awaiting approval</span>}
                          {app.status === "pending_payment" && (
                            <span className="font-medium text-amber-700"> · Payment not completed</span>
                          )}
                          {app.status === "rejected" && (
                            <p className="mt-1 text-sm text-red-600">
                              {app.rejectionReason ? `Reason: ${app.rejectionReason}` : "No reason was given."}
                            </p>
                          )}
                        </>
                      }
                    >
                      {app.status === "pending_payment" && (
                        <button type="button" onClick={() => openForPayment(app)} className={BUTTON_PRIMARY}>
                          Review and pay
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                      {app.status !== "pending_payment" && (
                        <button type="button" onClick={() => openForPayment(app)} className={BUTTON_SECONDARY}>
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          View
                        </button>
                      )}
                      {(app.status === "rejected" || app.status === "pending") && (
                        <button
                          type="button"
                          onClick={() => navigate(`/application?id=${encodeURIComponent(app._id)}`)}
                          className={app.status === "rejected" ? BUTTON_PRIMARY : BUTTON_SECONDARY}
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                          {app.status === "rejected" ? "Update application" : "Update"}
                        </button>
                      )}
                    </ApplicationRow>
                  ))}
                </ul>
              )
            ) : approvedApps.length === 0 ? (
              <EmptyState icon={Award} title="No approved certificates yet" description="Approved certificates show here, ready to download." />
            ) : (
              <ul className="divide-y divide-gray-100">
                {approvedApps.map((app) => (
                  <ApplicationRow key={app._id} app={app} detail={`Approved ${formatDate(app.updatedAt)}`}>
                    <button
                      type="button"
                      disabled={openingCertificateId === app._id}
                      className={BUTTON_PRIMARY}
                      onClick={() => openCertificate(app)}
                    >
                      {openingCertificateId === app._id ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Download className="h-4 w-4" aria-hidden="true" />
                      )}
                      {openingCertificateId === app._id ? "Opening…" : "Download"}
                    </button>
                    <button type="button" onClick={() => openForPayment(app)} className={BUTTON_SECONDARY}>
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      View
                    </button>
                    <button
                      type="button"
                      className={BUTTON_SECONDARY}
                      onClick={() => navigate("/certificate-request", { state: { certificateId: app._id } })}
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Send Code
                    </button>
                  </ApplicationRow>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </StaffLayout>
  );
};

export default Dashboard;
