import { useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { CheckCircle2, FileText, Pencil, ShieldCheck, XCircle } from "lucide-react";
import box from "../images/box.png";
import blob from "../images/blob.png";
import Bg from "../images/Bg.png";
import download from "../images/download.png";
import { useMyApplications } from "@/api/applications";
import { certificatesApi } from "@/api/certificates";
import { queryKeys } from "@/api/queryKeys";
import { useUser } from "@/context/userContext";
import ApplicantHeader from "@/components/layout/ApplicantHeader";
import type { Application } from "@/types/api";

type Tab = "noapplication" | "pending" | "approved";

const TAB_LABELS: Record<Tab, string> = {
  noapplication: "New Application",
  pending: "Pending",
  approved: "Approved",
};

const formatDate = (value: string | undefined) => (value ? new Date(value).toLocaleDateString() : "");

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
  const openForPayment = (app: Application) => navigate(`/application/${encodeURIComponent(app._id)}/review`);

  const handlePendingKeyDown = (event: KeyboardEvent, app: Application) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openForPayment(app);
    }
  };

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

  return (
    <div className="min-h-screen bg-gray-50">
      <ApplicantHeader />

      <main className="px-5 sm:px-10 py-8 space-y-10">
        <div>
          <h1 className="text-xl sm:text-2xl text-center md:text-left font-semibold text-gray-900">
            Welcome back, {user?.firstName ?? "User"}!
          </h1>
          <p className="mt-2 text-gray-500 font-medium text-sm sm:text-base text-center md:text-left">
            Manage your certificate applications and track their progress
          </p>
        </div>

        {!verified && (
          <div className="flex justify-center md:justify-start mt-4">
            <button
              type="button"
              onClick={() => navigate("/request-email-verify")}
              className="flex items-center gap-2 bg-red-500 text-white font-semibold px-5 py-2 rounded-md hover:bg-yellow-600 transition-colors"
            >
              <ShieldCheck className="h-5 w-5" />
              Verify Your Account
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20" role="status">
            <div className="w-10 h-10 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-600 mt-4 font-medium">Loading application data...</p>
          </div>
        ) : (
          <>
            {isError && (
              <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                We couldn’t load your applications. Please refresh the page.
              </p>
            )}

            <div className="relative rounded-xl p-6 sm:p-8 shadow-lg overflow-hidden">
              <img src={Bg} alt="" className="absolute inset-0 w-full h-full object-cover" />
              <img
                src={blob}
                alt=""
                className="absolute right-0 top-0 w-full h-full object-cover opacity-20 pointer-events-none"
              />
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-6">
                <h2 className="text-2xl sm:text-3xl font-semibold text-black drop-shadow-md text-center md:text-left">
                  Start a New Application
                </h2>
                <button
                  type="button"
                  className="bg-[#11860F] text-white px-3 sm:px-5 py-1.5 sm:py-2 text-sm sm:text-base rounded-md font-medium hover:bg-green-700 transition w-full sm:w-auto"
                  onClick={handleNewApplication}
                >
                  New Application
                </button>
              </div>
            </div>

            <section className="bg-white border border-gray-200 rounded-xl shadow-sm">
              <div className="flex border-b border-gray-200 flex-wrap" role="tablist">
                {(Object.keys(TAB_LABELS) as Tab[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab}
                    onClick={() => setSelectedTab(tab)}
                    className={`px-4 sm:px-6 py-3 text-sm sm:text-base font-bold ${
                      activeTab === tab
                        ? "text-black border-b-2 border-[#11860F]"
                        : "text-gray-500 border-b-2 border-transparent"
                    }`}
                  >
                    {TAB_LABELS[tab]}
                  </button>
                ))}
              </div>

              <div className="p-6" role="tabpanel">
                {activeTab === "noapplication" && (
                  <div className="flex flex-col items-center py-10 text-center">
                    <img src={box} alt="" className="w-24 sm:w-32 h-24 sm:h-32" />
                    <h3 className="text-lg sm:text-xl font-bold text-gray-900">No Applications Yet</h3>
                    <p className="text-gray-600 text-sm sm:text-base font-medium">
                      You haven’t started any certificate application yet.
                    </p>
                    <button
                      type="button"
                      className="bg-[#11860F] hover:bg-green-700 text-white px-5 sm:px-6 py-2.5 rounded-lg font-semibold mt-4"
                      onClick={handleNewApplication}
                    >
                      Start New Application
                    </button>
                  </div>
                )}

                {activeTab === "pending" && (
                  <ul className="space-y-4">
                    {pendingApps.length === 0 && (
                      <li className="text-gray-500 text-center py-6">No pending applications found.</li>
                    )}
                    {pendingApps.map((app) => {
                      const unpaid = app.status === "pending_payment";
                      return (
                        <li
                          key={app._id}
                          className={`border rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between transition ${
                            unpaid ? "cursor-pointer hover:bg-gray-50" : ""
                          }`}
                          onClick={unpaid ? () => openForPayment(app) : undefined}
                          onKeyDown={unpaid ? (event) => handlePendingKeyDown(event, app) : undefined}
                          role={unpaid ? "button" : undefined}
                          tabIndex={unpaid ? 0 : undefined}
                        >
                          <div className="flex items-center gap-3">
                            {app.status === "rejected" ? (
                              <XCircle className="text-red-600" aria-hidden="true" />
                            ) : (
                              <FileText className="text-gray-600" aria-hidden="true" />
                            )}
                            <div>
                              <p className="font-semibold text-gray-900">{app.fullNames || "Certificate of Origin"}</p>
                              <p className="text-gray-600 text-sm">Applied: {formatDate(app.createdAt)}</p>
                              {app.status === "rejected" && (
                                <p className="text-red-600 font-medium text-sm">
                                  Rejected{app.rejectionReason ? `: ${app.rejectionReason}` : ""}
                                </p>
                              )}
                              {app.status === "pending" && (
                                <p className="text-gray-500 font-medium text-sm">Awaiting approval</p>
                              )}
                              {unpaid && (
                                <p className="text-yellow-600 font-medium text-sm">
                                  Incomplete payment — click to review and pay
                                </p>
                              )}
                            </div>
                          </div>
                          {app.status === "rejected" && (
                            <button
                              type="button"
                              onClick={() => navigate(`/application?id=${encodeURIComponent(app._id)}`)}
                              className="mt-3 sm:mt-0 self-start sm:self-center inline-flex items-center gap-2 rounded-lg border border-green-700 px-4 py-2 text-sm font-semibold text-green-800 transition-colors hover:bg-green-50"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                              Update application
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {activeTab === "approved" && (
                  <ul className="space-y-4">
                    {approvedApps.length === 0 && (
                      <li className="text-gray-500 text-center py-6">No approved certificates yet.</li>
                    )}
                    {approvedApps.map((app) => (
                      <li
                        key={app._id}
                        className="border rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <CheckCircle2 className="text-green-600" aria-hidden="true" />
                          <div>
                            <p className="font-semibold text-gray-900">{app.fullNames || "Certificate of Origin"}</p>
                            <p className="text-gray-600 text-sm">Approved: {formatDate(app.updatedAt)}</p>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 mt-3 sm:mt-0">
                          <button
                            type="button"
                            disabled={openingCertificateId === app._id}
                            className="flex items-center gap-2 bg-[#11860F] text-white px-4 py-2 rounded-md hover:bg-green-700 transition disabled:opacity-60"
                            onClick={() => openCertificate(app)}
                          >
                            <img src={download} alt="" className="w-4 h-4" />
                            {openingCertificateId === app._id ? "Opening..." : "Download"}
                          </button>
                          <button
                            type="button"
                            className="flex items-center gap-2 bg-green-800 text-white px-4 py-2 rounded-md hover:bg-green-900 transition"
                            onClick={() => navigate("/certificate-request", { state: { certificateId: app._id } })}
                          >
                            <ShieldCheck className="h-5 w-5" />
                            Send Code
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
