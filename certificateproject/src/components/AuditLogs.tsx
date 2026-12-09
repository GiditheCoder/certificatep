import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { useAuditLogs, type AuditLogParams } from "@/api/admin";
import { getErrorMessage } from "@/lib/http";
import { getRole } from "@/lib/session";
import type { AuditLog } from "@/types/api";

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
    <tr className="align-top text-gray-700">
      <td className="break-words px-3 py-3">
        <div>{when.date}</div>
        {when.time && <div className="text-xs text-gray-500">{when.time}</div>}
      </td>
      <td className="break-words px-3 py-3">
        <div className="font-medium text-gray-900">{name || "—"}</div>
        <div className="text-xs">{log.admin?.email || "—"}</div>
        {roleAndLga && <div className="text-xs capitalize text-gray-500">{roleAndLga}</div>}
      </td>
      <td className="break-words px-3 py-3">{log.action ? formatAction(log.action) : "—"}</td>
      <td className="break-words px-3 py-3">
        {log.targetType && <div className="font-medium">{log.targetType}</div>}
        <span className="text-xs">{log.targetId || "—"}</span>
      </td>
      <td className="break-words px-3 py-3">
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
      <td className="break-words px-3 py-3">{log.ip || "—"}</td>
      <td className="break-words px-3 py-3" title={log.userAgent}>
        {deviceName(log.userAgent)}
      </td>
    </tr>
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
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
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
    <section className="min-w-0 w-full space-y-5 pt-12 md:pt-0" aria-labelledby="audit-logs-title">
      <header>
        <h1 id="audit-logs-title" className="text-2xl font-bold text-gray-900">
          Audit Logs
        </h1>
        <p className="mt-1 text-sm text-gray-600">Every sign-in, review and settings change made by officials.</p>
      </header>

      <form onSubmit={handleFilter} className="grid gap-3 rounded-lg border bg-gray-50 p-4 sm:grid-cols-2 lg:grid-cols-4" noValidate>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          From
          <input
            type="date"
            value={draft.startDate}
            onChange={(event) => setDraft((current) => ({ ...current, startDate: event.target.value }))}
            className="rounded border border-gray-300 bg-white px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          To
          <input
            type="date"
            value={draft.endDate}
            onChange={(event) => setDraft((current) => ({ ...current, endDate: event.target.value }))}
            className="rounded border border-gray-300 bg-white px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Rows per page
          <select
            value={params.limit}
            onChange={(event) => setParams((current) => ({ ...current, limit: Number(event.target.value), page: 1 }))}
            className="rounded border border-gray-300 bg-white px-3 py-2"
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
          className="self-end rounded bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800 disabled:opacity-60"
        >
          Apply filters
        </button>
        {rangeError && <p className="text-sm text-red-600 sm:col-span-2 lg:col-span-4">{rangeError}</p>}
      </form>

      {logs.isError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {getErrorMessage(logs.error, "Failed to load audit logs.")}
        </p>
      )}

      {logs.isLoading ? (
        <p role="status" className="flex items-center justify-center gap-2 py-10 text-gray-600">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Loading audit logs…
        </p>
      ) : rows.length === 0 && !logs.isError ? (
        <p className="py-10 text-center text-gray-500">No audit logs found.</p>
      ) : (
        rows.length > 0 && (
          <div className={`overflow-x-auto rounded-lg border bg-white ${logs.isFetching ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[900px] table-fixed text-left text-sm">
              <thead className="bg-gray-100 text-gray-700">
                <tr>
                  <th scope="col" className="w-[14%] px-3 py-3 font-semibold">Date</th>
                  <th scope="col" className="w-[18%] px-3 py-3 font-semibold">Admin</th>
                  <th scope="col" className="w-[10%] px-3 py-3 font-semibold">Action</th>
                  <th scope="col" className="w-[12%] px-3 py-3 font-semibold">Target</th>
                  <th scope="col" className="w-[20%] px-3 py-3 font-semibold">Details</th>
                  <th scope="col" className="w-[10%] px-3 py-3 font-semibold">IP</th>
                  <th scope="col" className="w-[16%] px-3 py-3 font-semibold">Device</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((log) => (
                  <LogRow key={log._id} log={log} />
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      <nav className="flex items-center justify-between text-sm" aria-label="Audit log pages">
        <span className="text-gray-600">
          Page {page} of {pageCount} · {total.toLocaleString()} entries
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setParams((current) => ({ ...current, page: page - 1 }))}
            disabled={page <= 1 || logs.isFetching}
            className="rounded border px-3 py-1.5 font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => setParams((current) => ({ ...current, page: page + 1 }))}
            disabled={page >= pageCount || logs.isFetching}
            className="rounded border px-3 py-1.5 font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </nav>
    </section>
  );
};

export default AuditLogs;
