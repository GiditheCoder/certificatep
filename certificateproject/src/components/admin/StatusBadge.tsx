import type { ApplicationStatus } from "@/types/api";

const STYLES: Record<ApplicationStatus, string> = {
  approved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
  pending: "bg-yellow-100 text-yellow-700",
  pending_payment: "bg-gray-100 text-gray-700",
};

const LABELS: Record<ApplicationStatus, string> = {
  approved: "Approved",
  rejected: "Rejected",
  pending: "Pending",
  pending_payment: "Awaiting payment",
};

/** Coloured pill for an application's status. */
const StatusBadge = ({ status }: { status: ApplicationStatus }) => (
  <span className={`px-3 py-1 text-[12px] rounded-lg font-semibold ${STYLES[status] ?? STYLES.pending}`}>
    {LABELS[status] ?? status}
  </span>
);

export default StatusBadge;
