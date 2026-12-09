import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Clock, Search, X } from "lucide-react";
import checkBox from "../../images/checkbox.png";
import box from "../../images/boxadmin.png";
import close from "../../images/closemark.png";
import { useApplicationsByStatus, type ReviewStatus } from "@/api/admin";
import { API_BASE_URL } from "@/config/env";
import type { Application } from "@/types/api";

type Row = Application & { reviewStatus: ReviewStatus };

const TABS: ReadonlyArray<{ label: string; status?: ReviewStatus }> = [
  { label: "All" },
  { label: "Pending", status: "pending" },
  { label: "Approved", status: "approved" },
  { label: "Rejected", status: "rejected" },
];

const BADGE: Record<ReviewStatus, { className: string; label: string; Icon: typeof Check }> = {
  approved: { className: "bg-green-200 text-green-700 font-medium", label: "Approved", Icon: Check },
  rejected: { className: "bg-red-100 text-red-700", label: "Rejected", Icon: X },
  pending: { className: "bg-yellow-100 text-yellow-700", label: "Pending", Icon: Clock },
};

const MONTHS = Array.from({ length: 12 }, (_, index) =>
  new Date(2000, index, 1).toLocaleString("default", { month: "long" })
);

const passportUrl = (passport: string | undefined) => {
  if (!passport) return null;
  return /^(https?:|data:|blob:)/i.test(passport) ? passport : `${API_BASE_URL}/${passport.replace(/^\/+/, "")}`;
};

const StatCard = ({ label, value, icon }: { label: string; value: number | string; icon: string }) => (
  <div className="flex-1 p-4 rounded-lg shadow-sm border border-gray-100">
    <p className="text-black font-bold text-xl sm:text-2xl">{label}</p>
    <div className="flex justify-between items-center mt-2">
      <p className="text-xl sm:text-2xl font-bold tabular-nums">{value}</p>
      <img src={icon} alt="" className="w-10 h-10" />
    </div>
  </div>
);

/** The official's applications, by review status, with search and a month/year filter. */
const ApplicationsPanel = () => {
  const navigate = useNavigate();
  const pending = useApplicationsByStatus("pending");
  const approved = useApplicationsByStatus("approved");
  const rejected = useApplicationsByStatus("rejected");
  const queries = [pending, approved, rejected];
  const loading = queries.some((query) => query.isLoading);
  const failed = queries.some((query) => query.isError);

  const [status, setStatus] = useState<ReviewStatus | undefined>();
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);

  const all = useMemo<Row[]>(
    () => [
      ...(pending.data ?? []).map((app) => ({ ...app, reviewStatus: "pending" as const })),
      ...(approved.data ?? []).map((app) => ({ ...app, reviewStatus: "approved" as const })),
      ...(rejected.data ?? []).map((app) => ({ ...app, reviewStatus: "rejected" as const })),
    ],
    [pending.data, approved.data, rejected.data]
  );

  const term = search.trim().toLowerCase();
  const rows = all.filter((app) => {
    if (status && app.reviewStatus !== status) return false;
    if (term && !(app.fullNames ?? "").toLowerCase().includes(term)) return false;
    if (month || year) {
      const date = new Date(app.updatedAt || app.createdAt);
      if (month && date.getMonth() + 1 !== Number(month)) return false;
      if (year && date.getFullYear() !== Number(year)) return false;
    }
    return true;
  });
  const dateFilterOn = Boolean(month || year);

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <StatCard label="Total Applications" value={loading ? "—" : all.length} icon={box} />
        <StatCard label="Approved" value={approved.data?.length ?? "—"} icon={checkBox} />
        <StatCard label="Rejected" value={rejected.data?.length ?? "—"} icon={close} />
      </div>

      {failed && (
        <p role="alert" className="mb-4 text-red-600">
          Some applications could not be loaded. Please refresh and try again.
        </p>
      )}

      <div className="flex items-center mb-4 relative flex-wrap gap-2">
        <div className="relative flex-1 min-w-[150px]">
          <input
            type="search"
            aria-label="Search applicants by name"
            placeholder="Search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full border border-gray-300 rounded-md py-2 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-green-600"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" aria-hidden="true" />
        </div>
        <button
          type="button"
          onClick={() => setFilterOpen((open) => !open)}
          aria-expanded={filterOpen}
          className={`flex items-center border rounded-md px-3 py-2 text-sm font-medium hover:bg-gray-50 ${
            dateFilterOn ? "border-green-600 text-green-700" : "border-gray-300 text-gray-700"
          }`}
        >
          Filters{dateFilterOn && " (on)"}
        </button>

        {filterOpen && (
          <div className="absolute right-0 top-12 z-40 w-72 rounded-lg border border-gray-200 bg-white p-5 shadow-xl">
            <h2 className="text-lg font-semibold mb-4 text-gray-800">Filter by date</h2>
            <label className="block text-sm font-medium text-gray-600">
              Month
              <select
                value={month}
                onChange={(event) => setMonth(event.target.value)}
                className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="">All months</option>
                {MONTHS.map((name, index) => (
                  <option key={name} value={index + 1}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-3 block text-sm font-medium text-gray-600">
              Year
              <input
                type="number"
                inputMode="numeric"
                min={2020}
                max={new Date().getFullYear()}
                value={year}
                onChange={(event) => setYear(event.target.value.slice(0, 4))}
                placeholder={String(new Date().getFullYear())}
                className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </label>
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => {
                  setMonth("");
                  setYear("");
                }}
                className="px-4 py-2 border rounded-md text-sm hover:bg-gray-50"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="px-4 py-2 bg-green-600 text-white rounded-md text-sm hover:bg-green-700"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <div className="flex font-semibold space-x-4 mb-4 border-b border-gray-300 min-w-max" role="tablist" aria-label="Application status">
          {TABS.map((tab) => (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={status === tab.status}
              onClick={() => setStatus(tab.status)}
              className={`py-2 px-4 -mb-px border-b-2 whitespace-nowrap ${
                status === tab.status ? "border-green-600 text-green-600" : "border-transparent text-gray-600"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p role="status" className="text-center py-10 text-gray-900 animate-pulse">
          Loading applications...
        </p>
      ) : rows.length === 0 ? (
        <p className="text-center py-10 font-medium text-gray-400">No applications match.</p>
      ) : (
        <ul className="bg-white border border-gray-200 rounded-md shadow-sm divide-y divide-gray-200">
          {rows.map((app) => {
            const badge = BADGE[app.reviewStatus];
            const photo = passportUrl(app.passport);
            const content = (
              <>
                <span className="w-12 h-12 shrink-0 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center">
                  {photo ? (
                    <img src={photo} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xs text-gray-400">No image</span>
                  )}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold truncate">{app.fullNames || "Unknown"}</span>
                  <span className="block text-xs text-gray-500">{new Date(app.createdAt).toLocaleDateString()}</span>
                </span>
                <span className={`text-xs px-3 py-1 rounded-full flex items-center gap-1 ${badge.className}`}>
                  <badge.Icon className="w-3 h-3" aria-hidden="true" />
                  {badge.label}
                </span>
              </>
            );
            return (
              <li key={app._id}>
                {app.reviewStatus === "pending" || app.reviewStatus === "rejected" ? (
                  <button
                    type="button"
                    onClick={() => navigate(`/approveapplications?id=${encodeURIComponent(app._id)}`, { state: { application: app } })}
                    className="flex w-full items-center p-4 gap-4 text-left hover:bg-gray-50"
                    aria-label={`Review application from ${app.fullNames || "unknown applicant"}`}
                  >
                    {content}
                  </button>
                ) : (
                  <div className="flex items-center p-4 gap-4">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
};

export default ApplicationsPanel;
