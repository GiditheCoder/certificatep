import type { ApplicationStatus } from "@/types/api";

const STYLES: Record<ApplicationStatus, { pill: string; dot: string; label: string }> = {
  approved: { pill: "bg-green-50 text-green-700 ring-green-600/15", dot: "bg-green-500", label: "Approved" },
  rejected: { pill: "bg-red-50 text-red-700 ring-red-600/15", dot: "bg-red-500", label: "Rejected" },
  pending: { pill: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500", label: "Pending" },
  pending_payment: { pill: "bg-gray-100 text-gray-600 ring-gray-500/15", dot: "bg-gray-400", label: "Awaiting payment" },
};

/** Pill with a coloured dot for an application's status. */
const StatusBadge = ({ status }: { status: ApplicationStatus }) => {
  const style = STYLES[status] ?? STYLES.pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {style.label ?? status}
    </span>
  );
};

export default StatusBadge;
