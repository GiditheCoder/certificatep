import { useDeferredValue, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  CalendarX,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Files,
  Inbox,
  Search,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { useAdminApplications, useApplicationSummary, type ReviewStatus } from "@/api/admin";
import { getErrorMessage } from "@/lib/http";
import type { Application, ApplicationSummary } from "@/types/api";
import LocationSelects from "@/components/admin/LocationSelects";
import { DEFAULT_STATE } from "@/components/admin/locations";
import StatusBadge from "@/components/admin/StatusBadge";
import { ALERT_ERROR, CARD, COMPACT_INPUT, COMPACT_LABEL, TABLE_HEAD } from "@/components/staff/styles";
import { Avatar, EmptyState, LoadingState, SegmentedTabs, StatCard, type Tone } from "@/components/staff/ui";

type SummaryCard = { key: keyof ApplicationSummary; label: string; icon: LucideIcon; tone: Tone };

const ALL_TIME: ReadonlyArray<SummaryCard> = [
  { key: "totalApplications", label: "Total applications", icon: Files, tone: "blue" },
  { key: "totalPending", label: "Pending", icon: Clock3, tone: "amber" },
  { key: "totalApproved", label: "Approved", icon: CheckCircle2, tone: "green" },
  { key: "totalRejected", label: "Rejected", icon: XCircle, tone: "red" },
];

const TODAY: ReadonlyArray<SummaryCard> = [
  { key: "todayCount", label: "Received today", icon: CalendarPlus, tone: "blue" },
  { key: "todayPending", label: "Pending today", icon: CalendarClock, tone: "amber" },
  { key: "todayApproved", label: "Approved today", icon: CalendarCheck, tone: "green" },
  { key: "todayRejected", label: "Rejected today", icon: CalendarX, tone: "red" },
];

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** Super-admin dashboard: totals and applications for a state or LGA. */
const AdminScreen = () => {
  const navigate = useNavigate();
  const open = (app: Application) =>
    navigate(`/approveapplications?id=${encodeURIComponent(app._id)}`, { state: { application: app } });
  const [location, setLocation] = useState({ state: DEFAULT_STATE, lga: "" });
  const [status, setStatus] = useState<ReviewStatus | undefined>();
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim().toLowerCase());

  // The totals follow the same state/LGA filter as the table.
  const summary = useApplicationSummary(location);
  const applications = useAdminApplications({ page: 1, state: location.state, lga: location.lga, status });

  const rows = (applications.data ?? []).filter((app) => (app.fullNames ?? "").toLowerCase().includes(deferredSearch));
  const scope = location.lga || `all of ${location.state}`;

  const cards = (list: ReadonlyArray<SummaryCard>) => (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4" aria-busy={summary.isFetching}>
      {list.map(({ key, label, icon, tone }) => (
        <StatCard
          key={key}
          label={label}
          icon={icon}
          tone={tone}
          loading={summary.isLoading}
          value={summary.data ? summary.data[key].toLocaleString() : "—"}
        />
      ))}
    </div>
  );

  return (
    <div className="space-y-6 sm:space-y-8">
      <section className={`${CARD} p-3 sm:p-5`} aria-label="Filters">
        <div className="grid grid-cols-2 gap-x-2.5 gap-y-2.5 sm:grid-cols-3 sm:gap-4">
          <LocationSelects
            state={location.state}
            lga={location.lga}
            onChange={setLocation}
            selectClassName={COMPACT_INPUT}
            labelClassName={COMPACT_LABEL}
          />
          <label className={`${COMPACT_LABEL} col-span-2 sm:col-span-1`}>
            Search
            <span className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Applicant name"
                className={`${COMPACT_INPUT} pl-10`}
              />
            </span>
          </label>
        </div>
      </section>

      {summary.isError ? (
        <p role="alert" className={ALERT_ERROR}>
          {getErrorMessage(summary.error, "Could not load the totals.")}
        </p>
      ) : (
        <>
          <div>
            <h2 className="mb-2 text-sm font-semibold text-gray-900 sm:mb-3">
              All time <span className="font-normal text-gray-500">· {scope}</span>
            </h2>
            {cards(ALL_TIME)}
          </div>
          <div>
            <h2 className="mb-2 text-sm font-semibold text-gray-900 sm:mb-3">Today</h2>
            {cards(TODAY)}
          </div>
        </>
      )}

      <section className={CARD}>
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Applications</h2>
            <p className="mt-0.5 text-sm text-gray-500">Latest applications in {scope}.</p>
          </div>
          <SegmentedTabs
            label="Application status"
            value={status}
            onChange={setStatus}
            options={[
              { label: "All", value: undefined },
              { label: "Pending", value: "pending" },
              { label: "Approved", value: "approved" },
              { label: "Rejected", value: "rejected" },
            ]}
          />
        </div>

        {applications.isLoading ? (
          <LoadingState label="Loading applications…" />
        ) : applications.isError ? (
          <div className="p-5">
            <p role="alert" className={ALERT_ERROR}>
              {getErrorMessage(applications.error, "Unable to load applications.")}
            </p>
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Inbox} title="No applications found" description="Try another status, LGA or name." />
        ) : (
          <div className={`transition-opacity ${applications.isFetching ? "opacity-60" : ""}`}>
            {/* Phones: one card per application. */}
            <ul className="divide-y divide-gray-100 md:hidden">
              {rows.map((app) => (
                <li key={app._id}>
                  <button
                    type="button"
                    onClick={() => open(app)}
                    aria-label={`View application from ${app.fullNames || "unknown applicant"}`}
                    className="group flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-green-50/40"
                  >
                  <Avatar src={app.passport || null} name={app.fullNames} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold capitalize text-gray-900">{app.fullNames || "Unknown"}</p>
                      <StatusBadge status={app.status} />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-gray-500">
                      <span className="capitalize">{app.lga || "—"}</span> · {formatDate(app.createdAt)} ·{" "}
                      <span className="font-mono">{app._id.slice(-8).toUpperCase()}</span>
                    </p>
                    {app.status === "rejected" && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-red-600" title={app.rejectionReason}>
                        Reason: {app.rejectionReason || "No reason was given."}
                      </p>
                    )}
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-gray-300 group-hover:text-green-600" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full text-sm">
              <thead className={TABLE_HEAD}>
                <tr>
                  {["Applicant", "Reference", "LGA", "Submitted", "Status"].map((text) => (
                    <th key={text} scope="col" className="whitespace-nowrap px-5 py-3 sm:first:pl-6">
                      {text}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((app) => (
                  <tr
                    key={app._id}
                    onClick={() => open(app)}
                    className="cursor-pointer transition-colors hover:bg-green-50/30"
                  >
                    <td className="px-5 py-3.5 sm:pl-6">
                      <span className="flex items-center gap-3">
                        <Avatar src={app.passport || null} name={app.fullNames} size="sm" />
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            open(app);
                          }}
                          className="whitespace-nowrap font-medium capitalize text-gray-900 hover:text-green-700 hover:underline"
                        >
                          {app.fullNames || "Unknown"}
                        </button>
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-gray-500" title={app._id}>
                      {app._id.slice(-8).toUpperCase()}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 capitalize text-gray-600">{app.lga || "—"}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-gray-600">{formatDate(app.createdAt)}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={app.status} />
                      {app.status === "rejected" && (
                        <p className="mt-1 max-w-[16rem] truncate text-xs text-red-600" title={app.rejectionReason}>
                          {app.rejectionReason || "No reason was given."}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminScreen;
