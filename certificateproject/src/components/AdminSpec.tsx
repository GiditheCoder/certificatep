import { useSearchParams } from "react-router-dom";
import { useUser } from "@/context/userContext";
import StaffLayout from "@/components/staff/StaffLayout";
import OfficialSignUp from "./OfficialSignUp";
import StaffList from "./admin/StaffList";
import DownloadReport from "./DownloadReport";
import AdminScreen from "./AdminScreen";
import AuditLogs from "./AuditLogs";
import Fees from "./Fees";
import LgaLogo from "./LgaLogo";

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};

const VIEWS = {
  staff: { title: "Staff", description: "Every LGA official. Edit their details or remove their access." },
  registerOfficial: {
    title: "Register official",
    description: "Create an account for an LGA official. Their sign-in details are emailed to them.",
  },
  downloadReport: { title: "Reports", description: "Email yourself a spreadsheet of applications for any period." },
  auditLogs: { title: "Audit logs", description: "Every sign-in, review and settings change made by officials." },
  fees: { title: "Fees", description: "Payment amounts and processing charges applicants pay." },
  lgaLogo: { title: "LGA logo", description: "The logo printed on certificates for each LGA." },
} as const;

type View = keyof typeof VIEWS;
const isView = (value: string | null): value is View => value !== null && value in VIEWS;

/** Super-admin panel. The open section is kept in `?view=` so refresh, Back and the sidebar work. */
const AdminSpec = () => {
  const { user } = useUser();
  const [params] = useSearchParams();
  const requested = params.get("view");
  const view = isView(requested) ? requested : null;
  const lga = user && "lga" in user ? String(user.lga ?? "").trim() : "";
  const firstName = user?.firstName ? user.firstName.charAt(0).toUpperCase() + user.firstName.slice(1) : "";

  if (!view) {
    return (
      <StaffLayout
        title={`${greeting()}${firstName ? `, ${firstName}` : ""}`}
        description="Applications across the state at a glance."
      >
        <AdminScreen />
      </StaffLayout>
    );
  }

  return (
    <StaffLayout title={VIEWS[view].title} description={VIEWS[view].description}>
      {view === "staff" && <StaffList />}
      {view === "registerOfficial" && <OfficialSignUp />}
      {view === "downloadReport" && <DownloadReport />}
      {view === "auditLogs" && <AuditLogs />}
      {view === "fees" && <Fees />}
      {view === "lgaLogo" && <LgaLogo lga={lga} />}
    </StaffLayout>
  );
};

export default AdminSpec;
