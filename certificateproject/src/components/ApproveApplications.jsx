import React, { useState , useEffect } from "react";
import { ArrowLeft, Clock, X, Check } from "lucide-react";
import axios from "axios";
import StateLogo from "../images/owode.jpeg";
import { LogOutIcon } from "lucide-react";
import MenuLogo from "../images/menu.png";
import CloseLogo from "../images/close.png";
import { useNavigate, useLocation } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { API_BASE_URL } from "@/config/env";



const ApproveApplications = () => {
  const baseURL = API_BASE_URL;
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState("");
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [signatureStatus, setSignatureStatus] = useState("loading");
  const [signatureCheckAttempt, setSignatureCheckAttempt] = useState(0);

const location = useLocation();
const { application: passedApplication } = location.state || {};



const [application, setApplication] = useState(passedApplication || null);

const navigate = useNavigate();

useEffect(() => {
  if (!application) {
    navigate("/official"); // go back if no application is selected
  }
}, [application, navigate]);


  const Admin = JSON.parse(localStorage.getItem("user"));

  useEffect(() => {
    let isMounted = true;

    const checkSignature = async () => {
      if (!Admin?.lga) {
        setSignatureStatus("missing");
        return;
      }

      setSignatureStatus("loading");
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(
          `${baseURL}/api/v1/signatory/${encodeURIComponent(Admin.lga)}`,
          { headers: { Authorization: "Bearer " + token } }
        );
        const signatory = response?.data?.data ?? response?.data;
        const hasSignature = Boolean(
          signatory?.chairmanSignature || signatory?.secretarySignature
        );

        if (isMounted) {
          setSignatureStatus(hasSignature ? "ready" : "missing");
        }
      } catch (error) {
        console.error("Unable to verify admin signature:", error);
        if (isMounted) {
          setSignatureStatus("error");
        }
      }
    };

    checkSignature();
    return () => {
      isMounted = false;
    };
  }, [Admin?.lga, signatureCheckAttempt]);

 

    const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/official");
  };

  
const handleApprove = async () => {
  if (signatureStatus !== "ready") {
    toast.error("Upload a signature before approving or rejecting applications.");
    return;
  }

  try {
    setLoading("approve");
    const token = localStorage.getItem("token");

    const approvalResponse = await axios.post(
      `${baseURL}/api/v1/admin/application/${application._id}?approve=true`,
      {}, // ✅ empty body
      {
        headers: { Authorization: "Bearer " + token },
      }
    );
    console.log("Approval API response:", approvalResponse.data);

    setApplication((prev) => ({ ...prev, status: "Approved" }));
    toast.success("✅ Application successfully approved!");

    setTimeout(() => {
      navigate("/officialscreen");
    }, 1500);
  } catch (error) {
    console.error("Failed to approve application:", {
      status: error.response?.status,
      response: error.response?.data,
      message: error.message,
    });
    toast.error(
      error.response?.data?.message ||
        `Failed to approve application${error.response?.status ? ` (HTTP ${error.response.status})` : ""}. Please try again.`
    );
  } finally {
    setLoading("");
  }
};

const handleReject = () => {
  // Show modal to get rejection reason
  setShowRejectModal(true);
};

const handleConfirmReject = async () => {
  if (signatureStatus !== "ready") {
    toast.error("Upload a signature before approving or rejecting applications.");
    return;
  }

  // Validate rejection reason
  if (!rejectionReason.trim()) {
    toast.error("❌ Rejection reason is required!");
    return;
  }

  try {
    setLoading("reject");
    const token = localStorage.getItem("token");

    await axios.post(
      `${baseURL}/api/v1/admin/application/${application._id}?approve=false`,
      { rejectionReason: rejectionReason.trim() }, // ✅ include rejectionReason when approve=false
      {
        headers: { Authorization: "Bearer " + token },
      }
    );

    setApplication((prev) => ({ ...prev, status: "Rejected" }));
    toast.success("🚫 Application successfully rejected!");

    setTimeout(() => {
      navigate("/officialscreen");
    }, 1500);
  } catch (error) {
    console.error("Failed to reject application:", {
      status: error.response?.status,
      response: error.response?.data,
      message: error.message,
    });
    toast.error(
      error.response?.data?.message ||
        `Failed to reject application${error.response?.status ? ` (HTTP ${error.response.status})` : ""}. Please try again.`
    );
  } finally {
    setLoading("");
    setShowRejectModal(false);
    setRejectionReason("");
  }
};

const handleCancelReject = () => {
  setShowRejectModal(false);
  setRejectionReason("");
};




  const handleBack = () => {
    navigate("/officialscreen");
  };

  return (
    <div className="min-h-screen bg-white p-6 font-sans text-gray-900">
      {/* Header */}
      <header className="flex justify-between items-center border-b border-gray-200 sm:px-8 md:px-0.5 pb-3 mb-6">
        <div className="flex items-center space-x-2">
          <img src={StateLogo} alt="State Logo" className="w-8 h-8 rounded-full" />
          <span className="text-base sm:text-lg font-semibold text-[#475467]">
            Obafemi Owode Local Government
          </span>
        </div>

        {/* Desktop User Info */}
        <div className="hidden sm:flex items-center space-x-3 text-sm">
          <div className="text-right">
            <p className="font-semibold">
              {`${Admin?.firstName || ""} ${Admin?.lastName || ""}`}
            </p>
            <p className="text-gray-400 font-medium text-xs">{Admin?.position}</p>
          </div>
          <LogOutIcon
            onClick={handleLogout}
            className="cursor-pointer hover:text-red-500 transition"
          />
        </div>

        {/* Mobile Menu Button */}
        <div className="sm:hidden">
          <img
            src={MenuLogo}
            alt="Menu"
            className="w-6 h-6 cursor-pointer"
            onClick={() => setMenuOpen(true)}
          />
        </div>
      </header>

      {/* Mobile User Menu */}
      {menuOpen && (
        <div className="sm:hidden absolute top-16 right-4 bg-white shadow-lg border rounded-md p-4 z-50 w-64">
          <div className="flex justify-between items-center mb-4">
            <p className="font-semibold">User Info</p>
            <img
              src={CloseLogo}
              alt="Close"
              className="w-5 h-5 cursor-pointer"
              onClick={() => setMenuOpen(false)}
            />
          </div>
          <div className="flex items-center space-x-3 text-sm">
            <div className="text-right">
              <p className="font-semibold">
                {`${Admin?.firstName || ""} ${Admin?.lastName || ""}`}
              </p>
              <p className="text-gray-400 font-medium text-xs">{Admin?.position}</p>
            </div>
            <LogOutIcon
              onClick={handleLogout}
              className="cursor-pointer hover:text-red-500 transition"
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Back Button */}
      <button
  onClick={handleBack}
  className="flex items-center justify-center sm:justify-start space-x-2 text-gray-600 hover:text-gray-900 mb-6 transition w-full sm:w-auto"
>
  <ArrowLeft className="w-4 h-4" />
  <span className="text-sm font-medium">Back to Applications</span>
</button>


      {/* Application Details Card */}
<div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 flex flex-col items-center text-center sm:text-left sm:items-start">
  {/* Title Section */}
  <div className="mb-8">
    <h1 className="text-2xl font-semibold text-gray-900 mb-1">
      Application Details
    </h1>
    <p className="text-sm text-gray-500 font-medium">
      Review and take action
    </p>
  </div>

  {signatureStatus === "loading" && (
    <p role="status" className="mb-6 w-full text-sm text-gray-600">
      Checking your LGA signature...
    </p>
  )}
  {signatureStatus === "missing" && (
    <div role="alert" className="mb-6 w-full rounded-md bg-amber-50 p-3 text-sm text-amber-800">
      Upload an LGA signature before you can approve or reject applications.
      {Admin?.lga && (
        <button
          type="button"
          onClick={() => navigate("/signatures", { state: { lga: Admin.lga } })}
          className="ml-2 font-semibold underline"
        >
          Upload signature
        </button>
      )}
    </div>
  )}
  {signatureStatus === "error" && (
    <div role="alert" className="mb-6 w-full rounded-md bg-red-50 p-3 text-sm text-red-700">
    Unable to verify your LGA signature. Approval and rejection are unavailable.
    <button
      type="button"
      onClick={() => setSignatureCheckAttempt((attempt) => attempt + 1)}
      className="ml-2 font-semibold underline"
    >
      Try again
    </button>
    </div>
  )}

  {/* Applicant Photo */}
      <div className="w-24 h-24 rounded-full overflow-hidden border border-gray-200 mb-4">
      {application.passport ? (
        <img
          src={
            application.passport.startsWith("data:image") ||
            application.passport.startsWith("http")
              ? application.passport
              : `${baseURL}/${application.passport}`
          }
          alt="Applicant Passport"
          className="w-full h-full object-cover"
          onError={(e) =>
            (e.target.src = "https://via.placeholder.com/40")
          }
        />
      ) : (
        <span className="text-xs text-gray-400 flex items-center justify-center h-full">
          No Image
        </span>
      )}
    </div>
 

  {/* Applicant Name */}
  <h2 className="text-xl font-semibold text-gray-900 mb-6">
     <p className="text-sm text-gray-500 mb-1 font-medium">
       Name
      </p>
    {application.fullNames}
  </h2>

  {/* Details Grid */}
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-6 mb-8 w-full">
    {/* Application ID */}
    <div>
      <p className="text-sm text-gray-500 mb-1 font-medium">
        Application ID
      </p>
      <p className="text-base font-medium text-gray-900">
        {application._id}
      </p>
    </div>

    {/* Status */}
    <div>
      <p className="text-sm text-gray-500 mb-1">Status</p>
      <div className="flex items-center justify-center sm:justify-start space-x-2">
        <Clock
          className={`w-4 h-4 ${
            application.status === "Approved"
              ? "text-green-600"
              : application.status === "Rejected"
              ? "text-red-600"
              : "text-yellow-600"
          }`}
        />
        <span
          className={`text-base font-medium ${
            application.status === "Approved"
              ? "text-green-600"
              : application.status === "Rejected"
              ? "text-red-600"
              : "text-yellow-600"
          }`}
        >
          {application.status}
        </span>
      </div>
    </div>

    {/* Date Submitted */}
    <div>
      <p className="text-sm text-gray-500 mb-1 font-medium">
        Date Submitted
      </p>
      <p className="text-base font-medium text-gray-900">
        {application?.createdAt
          ? new Date(application.createdAt).toLocaleString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })
          : "N/A"}
      </p>
    </div>

    {/* Certificate ID */}
    <div>
      <p className="text-sm text-gray-500 mb-1 font-medium">
       LGA
      </p>
      <p className="text-base font-medium text-gray-900">
        {application.lga || "N/A"}
      </p>
    </div>
  </div>

  {/* Document Section */}
  <div className="mb-8 w-full">
    <p className="text-sm text-gray-500 mb-2 font-medium">Native Political Ward</p>
    <p className="text-base font-medium text-gray-900">
      {application.nativePoliticalWard || "N/A"}
    </p>
  </div>
  {/* fatherName */}
   <div className="mb-8 w-full">
    <p className="text-sm text-gray-500 mb-2 font-medium">Father's Name</p>
    <p className="text-base font-medium text-gray-900">
      {application.fatherNames || "N/A"}
    </p>
  </div>
  {/* motherName */}
   <div className="mb-8 w-full">
    <p className="text-sm text-gray-500 mb-2 font-medium">Mother's Name</p>
    <p className="text-base font-medium text-gray-900">
      {application.motherNames || "N/A"}
    </p>
  </div>

   <div className="mb-8 w-full">
    <p className="text-sm text-gray-500 mb-2 font-medium">Address</p>
    <p className="text-base font-medium text-gray-900">
      {application.currentAddress || "N/A"}
    </p>
  </div>

   <div className="mb-8 w-full">
    <p className="text-sm text-gray-500 mb-2 font-medium">Village</p>
    <p className="text-base font-medium text-gray-900">
      {application.village || "N/A"}
    </p>
  </div>

  {/* nin */}
  <div className="mb-8 w-full">
    <p className="text-sm text-gray-500 mb-2 font-medium">Nin</p>
    <p className="text-base font-medium text-gray-900">
      {application.nin || "N/A"}
    </p>
  </div>

    {/* state */}
   <div className="mb-8 w-full">
    <p className="text-sm text-gray-500 mb-2 font-medium">State</p>
    <p className="text-base font-medium text-gray-900">
      {application.stateOfOrigin || "N/A"}
    </p>
  </div>

{application.lgaOfResident && (
  <div className="mb-8 w-full">
    <p className="text-sm text-gray-500 mb-2 font-medium">LGA of Residence</p>
    <p className="text-base font-medium text-gray-900">
      {application.lgaOfResident}
    </p>
  </div>
)}





 <div className="mb-8 w-full">
    <p className="text-sm text-gray-500 mb-2 font-medium">Native Town</p>
    <p className="text-base font-medium text-gray-900">
      {application.nativeTown || "N/A"}
    </p>
  </div>

   <div className="mb-8 w-full">
    <p className="text-sm text-gray-500 mb-2 font-medium">Community Head</p>
    <p className="text-base font-medium text-gray-900">
      {application.communityHead || "N/A"}
    </p>
  </div>


 
   {/* Action Buttons with loading */}
          <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-end sm:space-x-3 space-y-3 sm:space-y-0 w-full pt-6 border-t border-gray-200">
          <button
  onClick={handleReject}
  disabled={signatureStatus !== "ready" || loading === "reject"}
  className={`flex items-center justify-center space-x-2 px-6 py-2.5 border border-red-300 text-red-600 rounded-lg font-medium w-full sm:w-auto transition ${
    signatureStatus !== "ready" || loading === "reject" ? "opacity-30 cursor-not-allowed" : "hover:bg-red-50"
  }`}
>
  {loading === "reject" ? (
    <span className="animate-pulse">Rejecting...</span>
  ) : (
    <>
      <X className="w-4 h-4" />
      <span>Reject</span>
    </>
  )}
</button>

        <button
  onClick={handleApprove}
  disabled={signatureStatus !== "ready" || loading === "approve"}
  className={`flex items-center justify-center space-x-2 px-6 py-2.5 bg-green-600 text-white rounded-lg font-medium w-full sm:w-auto transition ${
    signatureStatus !== "ready" || loading === "approve" ? "opacity-70 cursor-not-allowed" : "hover:bg-green-700"
  }`}
>
  {loading === "approve" ? (
    <span className="animate-pulse">Approving...</span>
  ) : (
    <>
      <Check className="w-4 h-4" />
      <span>Approve</span>
    </>
  )}
</button>


</div>

      {/* Rejection Reason Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/20 bg-opacity-40 backdrop-blur-sm flex items-center justify-center z-50 p-4" style={{ backdropFilter: 'blur(6px)' }}>
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Reject Application
            </h3>
            <p className="text-sm font-semibold text-gray-600 mb-4">
              Please provide a reason for rejecting this application:
            </p>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter rejection reason..."
              className="w-full px-4 py-3 font-semibold border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none mb-4"
              rows="4"
            />
            <div className="flex items-center justify-end space-x-3">
              <button
                onClick={handleCancelReject}
                disabled={loading === "reject"}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                disabled={loading === "reject" || !rejectionReason.trim()}
                className={`px-4 py-2 bg-red-600 text-white rounded-lg font-medium transition ${
                  loading === "reject" || !rejectionReason.trim()
                    ? "opacity-50 cursor-not-allowed"
                    : "hover:bg-red-700"
                }`}
              >
                {loading === "reject" ? "Rejecting..." : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}

      </div>
      </div>
      <ToastContainer
  position="top-center"
  autoClose={2000}
  hideProgressBar={false}
  closeOnClick
  pauseOnHover
  draggable
  theme="colored"
/>

    </div>
  );
};

export default ApproveApplications;
