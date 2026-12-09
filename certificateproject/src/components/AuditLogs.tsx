import { useState, type FormEvent } from "react";
import { ScrollText } from "lucide-react";
import { useAuditLogs, type AuditLogParams } from "@/api/admin";
import { getErrorMessage } from "@/lib/http";
import { getRole } from "@/lib/session";
import type { AuditLog } from "@/types/api";
import { ALERT_ERROR, BUTTON_PRIMARY, BUTTON_SECONDARY, CARD, COMPACT_INPUT, COMPACT_LABEL, TABLE_HEAD } from "@/components/staff/styles";
import { EmptyState, LoadingState } from "@/components/staff/ui";

const PAGE_SIZES = [10, 20, 50, 100] as const;

const deviceName = (userAgent = "") => {
  if (/iPad/i.test(userAgent)) return "iPad";
  if (/iPhone|iPod/i.test(userAgent)) return "iPhone";
  if (/Android/i.test(userAgent)) return "Android device";
  if (/Windows/i.test(userAgent)) return "Windows PC";
  if (/Macintosh|Mac OS/i.test(userAgent)) return "Mac";
  if (/Linux/i.test(userAgent)) return "Linux device";
  return "Unknown device";
};

const formatAction = (action: string) =>
  action
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase()
    .replace(/^./, (first) => first.toUpperCase());

/** Turns `details` (object, JSON string or plain text) into label/value pairs. */
const detailEntries = (details: unknown): Array<[string, string]> => {
  let value = details;
  if (value === null || value === undefined || value === "") return [];
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return [["Details", value as string]];
    }
  }
  if (typeof value !== "object" || value === null) return [["Details", String(value)]];
  return Object.entries(value).map(([key, item]) => [
    key,
    typeof item === "object" && item !== null ? JSON.stringify(item) : String(item ?? "—"),
  ]);
};

const formatDateTime = (date: string | undefined) => {
  const parsed = date ? new Date(date) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) return { date: date || "—", time: "" };
  return { date: parsed.toLocaleDateString(), time: parsed.toLocaleTimeString() };
};

const LogRow = ({ log }: { log: AuditLog }) => {
  const when = formatDateTime(log.createdAt);
  const details = detailEntries(log.details);
  const name = [log.admin?.firstName, log.admin?.lastName].filter(Boolean).join(" ");
  const roleAndLga = [log.admin?.role?.replace("_", " "), log.admin?.lga].filter(Boolean).join(" · ");
  return (
    <tr className="align-top text-gray-700 transition-colors hover:bg-gray-50/60">
      <td className="break-words px-4 py-3.5 text-gray-700">
        <div>{when.date}</div>
        {when.time && <div className="text-xs text-gray-500">{when.time}</div>}
      </td>
      <td className="break-words px-4 py-3.5 text-gray-700">
        <div className="font-medium capitalize text-gray-900">{name || "—"}</div>
        <div className="text-xs">{log.admin?.email || "—"}</div>
        {roleAndLga && <div className="text-xs capitalize text-gray-500">{roleAndLga}</div>}
      </td>
      <td className="break-words px-4 py-3.5 text-gray-700">
        {log.action ? (
          <span className="inline-flex rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/15">
            {formatAction(log.action)}
          </span>
        ) : (
          "—"
        )}
      </td>
      <td className="break-words px-4 py-3.5 text-gray-700">
        {log.targetType && <div className="font-medium">{log.targetType}</div>}
        <span className="text-xs">{log.targetId || "—"}</span>
      </td>
      <td className="break-words px-4 py-3.5 text-gray-700">
        {details.length === 0 ? (
          "—"
        ) : (
          <dl className="space-y-1 text-xs">
            {details.map(([key, value]) => (
              <div key={key}>
                <dt className="inline font-semibold">{key}: </dt>
                <dd className="inline break-all">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </td>
      <td className="break-words px-4 py-3.5 text-gray-700">{log.ip || "—"}</td>
      <td className="break-words px-4 py-3.5 text-gray-700" title={log.userAgent}>
        {deviceName(log.userAgent)}
      </td>
    </tr>
  );
};

/** Phones: the same entry as a compact card. */
const LogCard = ({ log }: { log: AuditLog }) => {
  const when = formatDateTime(log.createdAt);
  const details = detailEntries(log.details);
  const name = [log.admin?.firstName, log.admin?.lastName].filter(Boolean).join(" ");
  return (
    <li className="space-y-2 px-4 py-3.5 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold capitalize text-gray-900">{name || "—"}</p>
          <p className="truncate text-xs text-gray-500">{log.admin?.email || "—"}</p>
        </div>
        {log.action && (
          <span className="shrink-0 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/15">
            {formatAction(log.action)}
          </span>
        )}
      </div>
      {(log.targetType || log.targetId) && (
        <p className="truncate text-xs text-gray-600">
          <span className="font-medium text-gray-800">{log.targetType}</span> {log.targetId}
        </p>
      )}
      {details.length > 0 && (
        <p className="break-all rounded-lg bg-gray-50 px-2.5 py-1.5 text-xs text-gray-600">
          {details.map(([key, value]) => `${key}: ${value}`).join(" · ")}
        </p>
      )}
      <p className="text-xs text-gray-400">
        {when.date}
        {when.time && ` ${when.time}`} · {log.ip || "—"} · <span title={log.userAgent}>{deviceName(log.userAgent)}</span>
      </p>
    </li>
  );
};

/** Super-admin view of who did what, filterable by date and paginated. */
const AuditLogs = () => {
  const isSuperAdmin = getRole() === "super_admin";
  const [draft, setDraft] = useState({ startDate: "", endDate: "" });
  const [params, setParams] = useState<Required<Pick<AuditLogParams, "page" | "limit">> & AuditLogParams>({
    page: 1,
    limit: 20,
  });
  const [rangeError, setRangeError] = useState("");
  const logs = useAuditLogs(params, isSuperAdmin);

  if (!isSuperAdmin) {
    return (
      <p role="alert" className={ALERT_ERROR}>
        Only super admins can view audit logs.
      </p>
    );
  }

  const handleFilter = (event: FormEvent) => {
    event.preventDefault();
    if (draft.startDate && draft.endDate && draft.startDate > draft.endDate) {
      setRangeError("The start date must be on or before the end date.");
      return;
    }
    setRangeError("");
    setParams((current) => ({ ...current, ...draft, page: 1 }));
  };

  const page = logs.data?.page ?? params.page;
  const total = logs.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / params.limit));
  const rows = logs.data?.data ?? [];

  return (
    <section className="min-w-0 w-full space-y-6" aria-label="Audit logs">
      <form onSubmit={handleFilter} className={`${CARD} grid grid-cols-2 gap-2.5 p-3 sm:gap-4 sm:p-5 lg:grid-cols-4`} noValidate>
        <label className={COMPACT_LABEL}>
          From
          <input
            type="date"
            value={draft.startDate}
            onChange={(event) => setDraft((current) => ({ ...current, startDate: event.target.value }))}
            className={COMPACT_INPUT}
          />
        </label>
        <label className={COMPACT_LABEL}>
          To
          <input
            type="date"
            value={draft.endDate}
            onChange={(event) => setDraft((current) => ({ ...current, endDate: event.target.value }))}
            className={COMPACT_INPUT}
          />
        </label>
        <label className={COMPACT_LABEL}>
          Rows per page
          <select
            value={params.limit}
            onChange={(event) => setParams((current) => ({ ...current, limit: Number(event.target.value), page: 1 }))}
            className={COMPACT_INPUT}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={logs.isFetching}
          className={`${BUTTON_PRIMARY} self-end py-2 sm:py-2.5`}
        >
          Apply filters
        </button>
        {rangeError && <p className="col-span-2 text-sm text-red-600 lg:col-span-4">{rangeError}</p>}
      </form>

      {logs.isError && (
        <p role="alert" className={ALERT_ERROR}>
          {getErrorMessage(logs.error, "Failed to load audit logs.")}
        </p>
      )}

      {logs.isLoading ? (
        <div className={CARD}>
          <LoadingState label="Loading audit logs…" />
        </div>
      ) : rows.length === 0 && !logs.isError ? (
        <div className={CARD}>
          <EmptyState icon={ScrollText} title="No audit logs found" description="Try a wider date range." />
        </div>
      ) : (
        rows.length > 0 && (
          <div className={`${CARD} overflow-hidden ${logs.isFetching ? "opacity-60" : ""}`}>
            <ul className="divide-y divide-gray-100 md:hidden">
              {rows.map((log) => (
                <LogCard key={log._id} log={log} />
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] table-fixed text-left text-sm">
              <thead className={TABLE_HEAD}>
                <tr>
                  <th scope="col" className="w-[14%] px-4 py-3">Date</th>
                  <th scope="col" className="w-[18%] px-4 py-3">Admin</th>
                  <th scope="col" className="w-[10%] px-4 py-3">Action</th>
                  <th scope="col" className="w-[12%] px-4 py-3">Target</th>
                  <th scope="col" className="w-[20%] px-4 py-3">Details</th>
                  <th scope="col" className="w-[10%] px-4 py-3">IP</th>
                  <th scope="col" className="w-[16%] px-4 py-3">Device</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((log) => (
                  <LogRow key={log._id} log={log} />
                ))}
              </tbody>
            </table>
            </div>
          </div>
        )
      )}

      <nav className="flex flex-wrap items-center justify-between gap-2 text-sm" aria-label="Audit log pages">
        <span className="text-gray-500">
          Page {page} of {pageCount} · {total.toLocaleString()} entries
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setParams((current) => ({ ...current, page: page - 1 }))}
            disabled={page <= 1 || logs.isFetching}
            className={`${BUTTON_SECONDARY} px-3 py-1.5`}
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => setParams((current) => ({ ...current, page: page + 1 }))}
            disabled={page >= pageCount || logs.isFetching}
            className={`${BUTTON_SECONDARY} px-3 py-1.5`}
          >
            Next
          </button>
        </div>
      </nav>
    </section>
  );
};

export default AuditLogs;
