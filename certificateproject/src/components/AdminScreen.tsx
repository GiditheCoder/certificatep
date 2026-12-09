import { useDeferredValue, useState } from "react";
import { Loader2, LogOut } from "lucide-react";
import box from "../images/boxadmin.png";
import checkBox from "../images/checkbox.png";
import close from "../images/closemark.png";
import load from "../images/load.png";
import mark from "../images/mark.png";
import plus from "../images/add.png";
import reject from "../images/cross.png";
import pending from "../images/wall-clock.png";
import { useAdminApplications, useApplicationSummary, type ReviewStatus } from "@/api/admin";
import { useSignOut } from "@/hooks/useSignOut";
import { getErrorMessage } from "@/lib/http";
import type { ApplicationSummary } from "@/types/api";
import LocationSelects from "@/components/admin/LocationSelects";
import { DEFAULT_STATE } from "@/components/admin/locations";
import StatusBadge from "@/components/admin/StatusBadge";

const SUMMARY_CARDS: ReadonlyArray<{ key: keyof ApplicationSummary; label: string; icon: string }> = [
  { key: "totalApplications", label: "Total", icon: box },
  { key: "totalApproved", label: "Approved", icon: checkBox },
  { key: "totalRejected", label: "Rejected", icon: close },
  { key: "totalPending", label: "Pending", icon: load },
  { key: "todayApproved", label: "Today Approved", icon: mark },
  { key: "todayCount", label: "Today Count", icon: plus },
  { key: "todayPending", label: "Today Pending", icon: pending },
  { key: "todayRejected", label: "Today Rejected", icon: reject },
];

const TABS: ReadonlyArray<{ label: string; status?: ReviewStatus }> = [
  { label: "All" },
  { label: "Pending", status: "pending" },
  { label: "Approved", status: "approved" },
  { label: "Rejected", status: "rejected" },
];

/** Super-admin dashboard: totals and applications for a state or LGA. */
const AdminScreen = () => {
  const signOut = useSignOut();
  const [location, setLocation] = useState({ state: DEFAULT_STATE, lga: "" });
  const [status, setStatus] = useState<ReviewStatus | undefined>();
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim().toLowerCase());

  // The totals follow the same state/LGA filter as the table.
  const summary = useApplicationSummary(location);
  const applications = useAdminApplications({ page: 1, state: location.state, lga: location.lga, status });

  const rows = (applications.data ?? []).filter((app) => (app.fullNames ?? "").toLowerCase().includes(deferredSearch));

  return (
    <div className="min-h-screen p-2 bg-white">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <button
          type="button"
          onClick={signOut}
          className="flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-[#11860F]"
        >
          <LogOut className="h-5 w-5" aria-hidden="true" />
          Sign out
        </button>
      </div>

      {summary.isError ? (
        <p role="alert" className="mb-6 text-sm text-red-600">
          {getErrorMessage(summary.error, "Could not load the totals.")}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6" aria-busy={summary.isFetching}>
          {SUMMARY_CARDS.map(({ key, label, icon }) => (
            <div key={key} className="p-6 border rounded-md shadow-sm bg-white">
              <p className="font-bold text-xl">{label}</p>
              <div className="flex justify-between items-center mt-2">
                <p className="text-2xl font-bold tabular-nums">
                  {summary.data ? summary.data[key].toLocaleString() : <span className="text-gray-300">—</span>}
                </p>
                <img src={icon} className="w-8 h-8" alt="" />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mb-4 grid gap-3 rounded-lg border bg-gray-50 p-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Search by name
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Applicant name"
            className="rounded border border-gray-300 bg-white px-3 py-2"
          />
        </label>
        <LocationSelects state={location.state} lga={location.lga} onChange={setLocation} />
      </div>

      <div className="flex font-semibold border-b mb-4 space-x-4" role="tablist" aria-label="Application status">
        {TABS.map((tab) => (
          <button
            key={tab.label}
            type="button"
            role="tab"
            aria-selected={status === tab.status}
            onClick={() => setStatus(tab.status)}
            className={`pb-2 ${status === tab.status ? "border-b-2 border-green-600 text-green-600" : "text-gray-600"}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {applications.isLoading ? (
        <p role="status" className="py-10 flex justify-center items-center gap-2 text-gray-600">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Loading applications…
        </p>
      ) : applications.isError ? (
        <p role="alert" className="py-10 text-center text-red-600">
          {getErrorMessage(applications.error, "Unable to load applications.")}
        </p>
      ) : rows.length === 0 ? (
        <p className="py-10 text-center text-gray-500">No applications found.</p>
      ) : (
        <div className={`overflow-x-auto border border-gray-200 rounded-xl shadow-sm bg-white ${applications.isFetching ? "opacity-60" : ""}`}>
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 border-b text-gray-700">
              <tr>
                {["ID", "Date", "Name", "Status", "LGA"].map((text) => (
                  <th key={text} scope="col" className="py-3 px-4 text-left text-[15px] font-semibold tracking-wide">
                    {text}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((app) => (
                <tr key={app._id} className="border-b hover:bg-gray-50 transition-colors text-gray-700">
                  <td className="py-3 px-4 text-[15px] font-medium" title={app._id}>
                    {app._id.slice(0, 8)}
                  </td>
                  <td className="py-3 px-4 text-[15px]">{new Date(app.createdAt).toLocaleDateString()}</td>
                  <td className="py-3 px-4 text-[15px] font-semibold capitalize">{app.fullNames}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="py-3 px-4 text-[15px] capitalize">{app.lga || "N/A"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminScreen;
