import { useSearchParams } from "react-router-dom";
import { useUser } from "@/context/userContext";
import ApplicationsPanel from "@/components/official/ApplicationsPanel";
import CertificatesPanel from "@/components/official/CertificatesPanel";
import StaffLayout from "@/components/staff/StaffLayout";

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};

/** An LGA official's home: applications to review (default) or certificates issued (?tab=certificates). */
const OfficialScreen = () => {
  const { user } = useUser();
  const [params] = useSearchParams();
  const showCertificates = params.get("tab") === "certificates";
  const lga = user && "lga" in user ? String(user.lga ?? "") : "";
  const firstName = user?.firstName ? user.firstName.charAt(0).toUpperCase() + user.firstName.slice(1) : "";

  return showCertificates ? (
    <StaffLayout
      title="Certificates"
      description={`Certificates issued${lga ? ` for ${lga}` : ""}. Revoke any that should no longer be valid.`}
    >
      <CertificatesPanel />
    </StaffLayout>
  ) : (
    <StaffLayout
      title={`${greeting()}${firstName ? `, ${firstName}` : ""}`}
      description={`Here's what's waiting for review${lga ? ` in ${lga}` : ""}.`}
    >
      <ApplicationsPanel />
    </StaffLayout>
  );
};

export default OfficialScreen;
