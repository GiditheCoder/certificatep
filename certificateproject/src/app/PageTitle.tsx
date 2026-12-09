import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const SITE = "Obafemi Owode Certificate of Origin";

/** Browser-tab titles by path. Paths not listed fall back to the site name. */
const TITLES: Array<[match: string | RegExp, title: string]> = [
  ["/signup", "Create an account"],
  ["/login", "Sign in"],
  ["/role", "Choose how to sign in"],
  ["/forgot-password", "Reset your password"],
  ["/resetpassword", "Set a new password"],
  ["/verify-email", "Verify your email"],
  ["/request-email-verify", "Verify your email"],
  ["/certificate-verify", "Verify a certificate"],
  ["/cert-validation", "Certificate check"],
  [/^\/certificate-confirmation\//, "Certificate confirmation"],
  ["/dashboard", "My applications"],
  ["/application", "Apply for a certificate"],
  [/^\/application\/[^/]+\/review$/, "Your application"],
  ["/bank-transfer", "Bank transfer"],
  ["/successful", "Payment successful"],
  ["/certificate-request", "Send verification code"],
  [/^\/certificate\//, "Your certificate"],
  ["/settings", "Settings"],
  ["/official", "Staff sign in"],
  ["/officialforgotpassword", "Reset your password"],
  ["/officialresetpassword", "Set a new password"],
  ["/officialscreen", "Applications"],
  ["/approveapplications", "Application"],
  ["/signatures", "Signatures"],
  ["/staff/settings", "Settings"],
  ["/downloadreport", "Reports"],
  ["/adminspec", "Admin"],
];

/** Super-admin sections share one path; the view in the query names the section. */
const ADMIN_VIEWS: Record<string, string> = {
  staff: "Staff",
  registerOfficial: "Register official",
  downloadReport: "Reports",
  auditLogs: "Audit logs",
  fees: "Fees",
  lgaLogo: "LGA logo",
};

const titleFor = (pathname: string, search: string) => {
  if (pathname === "/") return `Certificate of Origin | Obafemi Owode Local Government, Ogun State`;
  if (pathname === "/adminspec") {
    const view = new URLSearchParams(search).get("view") ?? "";
    return `${ADMIN_VIEWS[view] ?? "Overview"} · ${SITE}`;
  }
  const found = TITLES.find(([match]) => (typeof match === "string" ? match === pathname : match.test(pathname)));
  return found ? `${found[1]} · ${SITE}` : SITE;
};

/** Keeps the browser-tab title in step with the current page. */
const PageTitle = () => {
  const { pathname, search } = useLocation();
  useEffect(() => {
    document.title = titleFor(pathname, search);
  }, [pathname, search]);
  return null;
};

export default PageTitle;
