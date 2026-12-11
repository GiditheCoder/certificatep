import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import PageLoader from "@/components/ui/PageLoader";
import AppProviders from "./AppProviders";
import PageTitle from "./PageTitle";
import RequireAuth from "./RequireAuth";
import SessionExpiryHandler from "./SessionExpiryHandler";

// The landing page loads with the app; every other screen is fetched when first opened.
import Home from "@/components/Home";

const SignUp = lazy(() => import("@/components/SignUp"));
const Login = lazy(() => import("@/components/Login"));
const ForgotPassword = lazy(() => import("@/components/ForgotPassword"));
const Dashboard = lazy(() => import("@/components/Dashboard"));
const Application = lazy(() => import("@/components/Application"));
const ApplicationReview = lazy(() => import("@/components/ApplicationReview"));
const Successful = lazy(() => import("@/components/Successful"));
const Banktransfer = lazy(() => import("@/components/Banktransfer"));
const ResetPassword = lazy(() => import("@/components/ResetPassword"));
const OfficialLogin = lazy(() => import("@/components/OfficialLogin"));
const VerifyEmail = lazy(() => import("@/components/VerifyEmail"));
const RequestEmailVerification = lazy(() => import("@/components/RequestEmailVerification"));
const OfficialScreen = lazy(() => import("@/components/OfficialScreen"));
const ApproveApplications = lazy(() => import("@/components/ApproveApplications"));
const ApprovedCertificate = lazy(() => import("@/components/ApprovedCertificate"));
const VerifyCertificate = lazy(() => import("@/components/VerifyCertificate"));
const CertValidation = lazy(() => import("@/components/CertValidation"));
const CertificateConfirmation = lazy(() => import("@/components/CertificateConfirmation"));
const CertificateRequest = lazy(() => import("@/components/CertificateRequest"));
const Signatures = lazy(() => import("@/components/Signatures"));
const AdminSpec = lazy(() => import("@/components/AdminSpec"));
const ReportsPage = lazy(() => import("@/components/staff/ReportsPage"));
const StaffSettings = lazy(() => import("@/components/staff/StaffSettings"));

const STAFF = ["admin", "super_admin"] as const;

const App = () => (
  <AppProviders>
    <BrowserRouter>
      <SessionExpiryHandler />
      <PageTitle />
      <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* ---------- Public ---------- */}
        <Route path="/" element={<Home />} />
        {/* Sign in goes straight to the applicant login; staff use /official, shared with them directly. */}
        <Route path="/role" element={<Navigate to="/login" replace />} />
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

        {/* Staff auth pages (the password pages are shared with applicants). */}
        <Route path="/official" element={<OfficialLogin />} />
        <Route path="/officialforgotpassword" element={<ForgotPassword audience="staff" />} />
        <Route path="/officialresetpassword" element={<ResetPassword audience="staff" />} />

        {/* ---------- Applicants ---------- */}
        <Route element={<RequireAuth allow={["applicant"]} />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/application" element={<Application />} />
          <Route path="/application/:id/review" element={<ApplicationReview />} />
          <Route path="/settings" element={<StaffSettings />} />
          <Route path="/change-password" element={<Navigate to="/settings" replace />} />
          <Route path="/request-email-verify" element={<RequestEmailVerification />} />
          <Route path="/certificate-request" element={<CertificateRequest />} />
        </Route>

        {/* ---------- Applicants and staff ---------- */}
        <Route element={<RequireAuth allow={["applicant", ...STAFF]} />}>
          <Route path="/certificate/:id" element={<ApprovedCertificate />} />
        </Route>

        {/* ---------- Super admins ---------- */}
        <Route element={<RequireAuth allow={["super_admin"]} />}>
          <Route path="/officialsignup" element={<Navigate to="/adminspec?view=registerOfficial" replace />} />
          <Route path="/adminspec" element={<AdminSpec />} />
          {/* Old links to sections of the admin panel. */}
          <Route path="/adminscreen" element={<Navigate to="/adminspec" replace />} />
          <Route path="/dashboardwithfilter" element={<Navigate to="/adminspec" replace />} />
        </Route>

        {/* ---------- Staff (admin + super admin) ---------- */}
        <Route element={<RequireAuth allow={STAFF} />}>
          <Route path="/officialscreen" element={<OfficialScreen />} />
          <Route path="/staff/settings" element={<StaffSettings />} />
          <Route path="/officialchangepassword" element={<Navigate to="/staff/settings" replace />} />
          <Route path="/approveapplications" element={<ApproveApplications />} />
          <Route path="/signatures" element={<Signatures />} />
          {/* Old link: editing now happens on the same page. */}
          <Route path="/update-signatory" element={<Signatures />} />
          <Route path="/downloadreport" element={<ReportsPage />} />
        </Route>
      </Routes>
      </Suspense>
    </BrowserRouter>
  </AppProviders>
);

export default App;
