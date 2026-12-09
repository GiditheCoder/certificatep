import { BrowserRouter, Route, Routes } from "react-router-dom";
import AppProviders from "./AppProviders";
import RequireAuth from "./RequireAuth";
import SessionExpiryHandler from "./SessionExpiryHandler";

import Home from "@/components/Home";
import SignUp from "@/components/SignUp";
import Login from "@/components/Login";
import ForgotPassword from "@/components/ForgotPassword";
import ChangePassword from "@/components/ChangePassword";
import Dashboard from "@/components/Dashboard";
import Application from "@/components/Application";
import ApplicationReview from "@/components/ApplicationReview.jsx";
import Successful from "@/components/Successful.jsx";
import Banktransfer from "@/components/Banktransfer.jsx";
import ResetPassword from "@/components/ResetPassword";
import Role from "@/components/Role";
import OfficialLogin from "@/components/OfficialLogin";
import OfficialSignUp from "@/components/OfficialSignUp";
import VerifyEmail from "@/components/VerifyEmail";
import RequestEmailVerification from "@/components/RequestEmailVerification";
import OfficialScreen from "@/components/OfficialScreen.jsx";
import OfficialChangePassword from "@/components/OfficialChangePassword.jsx";
import OfficialForgotPassword from "@/components/OfficialForgotPassword.jsx";
import OfficialResetPassword from "@/components/OfficialResetPassword.jsx";
import OfficialResendOtp from "@/components/OfficialResendOtp.jsx";
import ApproveApplications from "@/components/ApproveApplications.jsx";
import ApprovedCertificate from "@/components/ApprovedCertificate";
import VerifyCertificate from "@/components/VerifyCertificate.jsx";
import CertValidation from "@/components/CertValidation.jsx";
import CertificateConfirmation from "@/components/CertificateConfirmation.jsx";
import CertificateRequest from "@/components/CertificateRequest.jsx";
import PublicCertificate from "@/components/PublicCertificate.jsx";
import Signatures from "@/components/Signatures.jsx";
import UpdateSignatory from "@/components/UpdateSignatory.jsx";
import AdminScreen from "@/components/AdminScreen.jsx";
import AdminSpec from "@/components/AdminSpec.jsx";
import DownloadReport from "@/components/DownloadReport.jsx";
import DashboardWithFilter from "@/components/DashboardWithFilter.jsx";

const STAFF = ["admin", "super_admin"] as const;

const App = () => (
  <AppProviders>
    <BrowserRouter>
      <SessionExpiryHandler />
      <Routes>
        {/* ---------- Public ---------- */}
        <Route path="/" element={<Home />} />
        <Route path="/role" element={<Role />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/resetpassword" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/successful" element={<Successful />} />
        {/* Also used by the public certificate-verification payment flow. */}
        <Route path="/bank-transfer" element={<Banktransfer />} />
        <Route path="/certificate-verify" element={<VerifyCertificate />} />
        <Route path="/cert-validation" element={<CertValidation />} />
        <Route path="/certificate-confirmation/:ref" element={<CertificateConfirmation />} />
        <Route path="/public-certificate/:id" element={<PublicCertificate />} />

        {/* Staff auth pages (OfficialLogin links to change-password before sign-in). */}
        <Route path="/official" element={<OfficialLogin />} />
        <Route path="/officialsignup" element={<OfficialSignUp />} />
        <Route path="/officialchangepassword" element={<OfficialChangePassword />} />
        <Route path="/officialforgotpassword" element={<OfficialForgotPassword />} />
        <Route path="/officialresendotp" element={<OfficialResendOtp />} />
        <Route path="/officialresetpassword" element={<OfficialResetPassword />} />

        {/* ---------- Applicants ---------- */}
        <Route element={<RequireAuth allow={["applicant"]} />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/application" element={<Application />} />
          <Route path="/application/:id/review" element={<ApplicationReview />} />
          <Route path="/change-password" element={<ChangePassword />} />
          <Route path="/request-email-verify" element={<RequestEmailVerification />} />
          <Route path="/certificate-request" element={<CertificateRequest />} />
        </Route>

        {/* ---------- Applicants and staff ---------- */}
        <Route element={<RequireAuth allow={["applicant", ...STAFF]} />}>
          <Route path="/certificate/:id" element={<ApprovedCertificate />} />
        </Route>

        {/* ---------- Staff (admin + super admin) ---------- */}
        {/* TODO(phase 4): restrict super-admin-only screens once their role rules are confirmed. */}
        <Route element={<RequireAuth allow={STAFF} />}>
          <Route path="/officialscreen" element={<OfficialScreen />} />
          <Route path="/approveapplications" element={<ApproveApplications />} />
          <Route path="/signatures" element={<Signatures />} />
          <Route path="/update-signatory" element={<UpdateSignatory />} />
          <Route path="/downloadreport" element={<DownloadReport />} />
          {/* Known bug (pre-existing): these are sub-views of AdminSpec and need its callbacks;
              opened directly, their Back/Apply/Filter buttons throw. Fix or remove in phase 4. */}
          {/* @ts-expect-error -- rendered without onBack/onApply, as before the port */}
          <Route path="/dashboardwithfilter" element={<DashboardWithFilter />} />
          {/* @ts-expect-error -- rendered without onOpenFilter, as before the port */}
          <Route path="/adminscreen" element={<AdminScreen />} />
          <Route path="/adminspec" element={<AdminSpec />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </AppProviders>
);

export default App;
