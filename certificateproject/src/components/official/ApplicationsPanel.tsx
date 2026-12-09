import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, ChevronRight, Clock3, Files, Inbox, Search, SlidersHorizontal, XCircle } from "lucide-react";
import { useApplicationsByStatus, type ReviewStatus } from "@/api/admin";
import { API_BASE_URL } from "@/config/env";
import type { Application } from "@/types/api";
import StatusBadge from "@/components/admin/StatusBadge";
import { ALERT_ERROR, BUTTON_PRIMARY, BUTTON_SECONDARY, CARD, INPUT, LABEL } from "@/components/staff/styles";
import { Avatar, EmptyState, LoadingState, SegmentedTabs, StatCard } from "@/components/staff/ui";

type Row = Application & { reviewStatus: ReviewStatus };

const MONTHS = Array.from({ length: 12 }, (_, index) =>
  new Date(2000, index, 1).toLocaleString("default", { month: "long" })
);

const passportUrl = (passport: string | undefined) => {
  if (!passport) return null;
  return /^(https?:|data:|blob:)/i.test(passport) ? passport : `${API_BASE_URL}/${passport.replace(/^\/+/, "")}`;
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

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
  const filterRef = useRef<HTMLDivElement>(null);

  // Close the filter popover on an outside click.
  useEffect(() => {
    if (!filterOpen) return undefined;
    const onClick = (event: MouseEvent) => {
      if (!filterRef.current?.contains(event.target as Node)) setFilterOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [filterOpen]);

  const all = useMemo<Row[]>(
    () =>
      [
        ...(pending.data ?? []).map((app) => ({ ...app, reviewStatus: "pending" as const })),
        ...(approved.data ?? []).map((app) => ({ ...app, reviewStatus: "approved" as const })),
        ...(rejected.data ?? []).map((app) => ({ ...app, reviewStatus: "rejected" as const })),
      ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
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
  const count = (data: Application[] | undefined) => data?.length ?? 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total applications" value={all.length} icon={Files} tone="blue" loading={loading} />
        <StatCard label="Awaiting review" value={count(pending.data)} icon={Clock3} tone="amber" loading={pending.isLoading} />
        <StatCard label="Approved" value={count(approved.data)} icon={CheckCircle2} tone="green" loading={approved.isLoading} />
        <StatCard label="Rejected" value={count(rejected.data)} icon={XCircle} tone="red" loading={rejected.isLoading} />
      </div>

      {failed && (
        <p role="alert" className={ALERT_ERROR}>
          Some applications could not be loaded. Please refresh and try again.
        </p>
      )}

      <section className={CARD}>
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <SegmentedTabs
            label="Application status"
            value={status}
            onChange={setStatus}
            options={[
              { label: "All", value: undefined, count: all.length },
              { label: "Pending", value: "pending", count: count(pending.data) },
              { label: "Approved", value: "approved", count: count(approved.data) },
              { label: "Rejected", value: "rejected", count: count(rejected.data) },
            ]}
          />
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1 lg:w-72 lg:flex-none">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search applicants by name"
                placeholder="Search applicants"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className={`${INPUT} pl-10`}
              />
            </div>
            <div className="relative" ref={filterRef}>
              <button
                type="button"
                onClick={() => setFilterOpen((open) => !open)}
                aria-expanded={filterOpen}
                className={`${BUTTON_SECONDARY} ${dateFilterOn ? "border-green-300 bg-green-50 text-green-800 hover:bg-green-50" : ""}`}
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Filters</span>
                {dateFilterOn && <span className="h-1.5 w-1.5 rounded-full bg-green-600" aria-label="(on)" />}
              </button>

              {filterOpen && (
                <div className="absolute right-0 top-full z-30 mt-2 w-72 rounded-2xl border border-gray-200 bg-white p-5 shadow-xl">
                  <p className="mb-4 text-sm font-semibold text-gray-900">Filter by date</p>
                  <label className={LABEL} htmlFor="filter-month">
                    Month
                  </label>
                  <select id="filter-month" value={month} onChange={(event) => setMonth(event.target.value)} className={INPUT}>
                    <option value="">All months</option>
                    {MONTHS.map((name, index) => (
                      <option key={name} value={index + 1}>
                        {name}
                      </option>
                    ))}
                  </select>
                  <label className={`${LABEL} mt-4`} htmlFor="filter-year">
                    Year
                  </label>
                  <input
                    id="filter-year"
                    type="number"
                    inputMode="numeric"
                    min={2020}
                    max={new Date().getFullYear()}
                    value={year}
                    onChange={(event) => setYear(event.target.value.slice(0, 4))}
                    placeholder={String(new Date().getFullYear())}
                    className={INPUT}
                  />
                  <div className="mt-5 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMonth("");
                        setYear("");
                      }}
                      className={BUTTON_SECONDARY}
                    >
                      Reset
                    </button>
                    <button type="button" onClick={() => setFilterOpen(false)} className={BUTTON_PRIMARY}>
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {loading ? (
          <LoadingState label="Loading applications…" />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={all.length ? "No applications match" : "No applications yet"}
            description={
              all.length ? "Try another status, name or date." : "New applications for your LGA will appear here."
            }
          />
        ) : (
          <ul className="divide-y divide-gray-100">
            {rows.map((app) => {
              const reviewable = app.reviewStatus === "pending" || app.reviewStatus === "rejected";
              const content = (
                <>
                  <Avatar src={passportUrl(app.passport)} name={app.fullNames} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold capitalize text-gray-900">
                      {app.fullNames || "Unknown applicant"}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-gray-500">
                      Applied {formatDate(app.createdAt)}
                      {app.nativeTown ? ` · ${app.nativeTown}` : ""}
                    </span>
                    {app.reviewStatus === "rejected" && (
                      <span className="mt-1 line-clamp-2 block text-xs text-red-600" title={app.rejectionReason}>
                        Reason: {app.rejectionReason || "No reason was given."}
                      </span>
                    )}
                  </span>
                  <StatusBadge status={app.reviewStatus} />
                  <ChevronRight
                    className={`h-4 w-4 shrink-0 ${reviewable ? "text-gray-300 group-hover:text-green-600" : "invisible"}`}
                    aria-hidden="true"
                  />
                </>
              );
              return (
                <li key={app._id}>
                  {reviewable ? (
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/approveapplications?id=${encodeURIComponent(app._id)}`, { state: { application: app } })
                      }
                      className="group flex w-full items-center gap-4 px-4 py-3.5 text-left transition hover:bg-green-50/40 sm:px-5"
                      aria-label={`Review application from ${app.fullNames || "unknown applicant"}`}
                    >
                      {content}
                    </button>
                  ) : (
                    <div className="flex items-center gap-4 px-4 py-3.5 sm:px-5">{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};

export default ApplicationsPanel;
