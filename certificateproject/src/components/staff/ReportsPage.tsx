import DownloadReport from "@/components/DownloadReport";
import StaffLayout from "./StaffLayout";

/** Standalone /downloadreport route, inside the staff layout. */
const ReportsPage = () => (
  <StaffLayout title="Reports" description="Email yourself a spreadsheet of applications for any period.">
    <DownloadReport />
  </StaffLayout>
);

export default ReportsPage;
