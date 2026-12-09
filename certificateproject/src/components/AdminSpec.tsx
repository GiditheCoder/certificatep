import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useUser } from "@/context/userContext";
import OfficialSignUp from "./OfficialSignUp";
import DownloadReport from "./DownloadReport";
import AdminScreen from "./AdminScreen";
import AuditLogs from "./AuditLogs";
import Fees from "./Fees";
import LgaLogo from "./LgaLogo";

const VIEWS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "registerOfficial", label: "Register Official" },
  { id: "downloadReport", label: "Download Report" },
  { id: "auditLogs", label: "Audit Logs" },
  { id: "fees", label: "Fees" },
  { id: "lgaLogo", label: "LGA Logo" },
] as const;

type View = (typeof VIEWS)[number]["id"];
const isView = (value: string | null): value is View => VIEWS.some((view) => view.id === value);

/** Super-admin panel. The open section is kept in `?view=` so refresh and Back work. */
const AdminSpec = () => {
  const { user } = useUser();
  const [params, setParams] = useSearchParams();
  const requested = params.get("view");
  const view: View = isView(requested) ? requested : "dashboard";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const lga = user && "lga" in user ? String(user.lga ?? "").trim() : "";

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const open = (next: View) => {
    setParams(next === "dashboard" ? {} : { view: next });
    setDrawerOpen(false);
  };

  const nav = (
    <nav className="flex flex-col p-4 gap-2 text-sm" aria-label="Admin sections">
      {VIEWS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          onClick={() => open(id)}
          aria-current={view === id ? "page" : undefined}
          className={`p-2 text-left font-semibold rounded hover:bg-green-100 ${view === id ? "bg-gray-100 text-green-800" : ""}`}
        >
          {label}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-gray-50 relative">
      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        aria-label="Open menu"
        className="md:hidden p-3 text-gray-700 absolute top-4 left-4 z-40"
      >
        <Menu size={24} />
      </button>

      <aside className="bg-white shadow-lg w-64 shrink-0 hidden md:flex flex-col">
        <div className="p-5 border-b text-xl font-bold text-center">Admin Panel</div>
        {nav}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-[999] flex md:hidden">
          <div className="w-64 bg-white shadow-lg h-full flex flex-col" role="dialog" aria-modal="true" aria-label="Admin menu">
            <div className="p-5 border-b flex justify-between items-center">
              <span className="font-bold">Admin Panel</span>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close menu">
                <X />
              </button>
            </div>
            {nav}
          </div>
          <div className="flex-1 bg-black/20" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      <main className="min-w-0 flex-1 p-3 pt-16 sm:px-6 sm:pb-6 sm:pt-16 md:pt-6">
        {view === "dashboard" && <AdminScreen />}
        {view === "registerOfficial" && <OfficialSignUp />}
        {view === "downloadReport" && <DownloadReport />}
        {view === "auditLogs" && <AuditLogs />}
        {view === "fees" && <Fees />}
        {view === "lgaLogo" && <LgaLogo lga={lga} />}
      </main>
    </div>
  );
};

export default AdminSpec;
