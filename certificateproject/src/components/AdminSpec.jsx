

import React, { useState } from "react";
import OfficialSignUp from "./OfficialSignUp";
import DownloadReport from "./DownloadReport";
import AdminScreen from "./AdminScreen";
import DashboardWithFilter from "./DashboardWithFilter";
import AuditLogs from "./AuditLogs";
import Fees from "./Fees";
import LgaLogo from "./LgaLogo";
import { Menu, X } from "lucide-react";

const AdminSpec = () => {
  const [activeView, setActiveView] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lgaLogoRequestId, setLgaLogoRequestId] = useState(0);
  const [admin] = useState(() => {
    const storedAdmin = localStorage.getItem("user");
    return storedAdmin ? JSON.parse(storedAdmin) : null;
  });
  const lga = admin?.lga?.trim() || "";

  const NavBtn = ({ view, label }) => (
    <button
      onClick={() => {
        setActiveView(view);
        setSidebarOpen(false);
        if (view === "lgaLogo") {
          setLgaLogoRequestId((requestId) => requestId + 1);
        }
      }}
      className={`p-2 font-semibold rounded hover:bg-green-200 ${
        activeView === view && "bg-gray-100"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex min-h-screen bg-gray-50 relative">
      {/* ===== MOBILE MENU BUTTON ===== */}
      <button
        onClick={() => setSidebarOpen(true)}
        className="md:hidden p-3 text-gray-700 absolute top-4 left-4 z-50"
      >
        <Menu size={24} />
      </button>

      {/* ===== DESKTOP SIDEBAR ===== */}
      <aside className="bg-white shadow-lg w-64 hidden md:flex flex-col">
        <div className="p-5 border-b text-xl font-bold text-center">
          Admin Panel
        </div>

        <nav className="flex flex-col p-4 gap-3 text-sm">
          <NavBtn view="dashboard" label="Dashboard" />
          <NavBtn view="registerOfficial" label="Register Official" />
          <NavBtn view="downloadReport" label="Download Report" />
          <NavBtn view="auditLogs" label="Audit Logs" />
          <NavBtn view="fees" label="Fees" />
          <NavBtn view="lgaLogo" label="LGA Logo" />
        </nav>
      </aside>

      {/* ===== MOBILE DRAWER (LEFT) ===== */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-[999] flex justify-start">
          {/* overlay */}
          <div
            className="flex-1 "
            onClick={() => setSidebarOpen(false)}
          />

          {/* drawer */}
          <div className="w-64 bg-white shadow-lg h-full flex flex-col animate-slideInLeft">
            <div className="p-5 border-b flex justify-between items-center">
              <span className="font-bold">Admin Panel</span>
              <X
                onClick={() => setSidebarOpen(false)}
                className="cursor-pointer"
              />
            </div>

            <nav className="flex flex-col p-4 gap-3 text-sm">
              <NavBtn view="dashboard" label="Dashboard" />
              <NavBtn view="registerOfficial" label="Register Official" />
              <NavBtn view="downloadReport" label="Download Report" />
              <NavBtn view="auditLogs" label="Audit Logs" />
              <NavBtn view="fees" label="Fees" />
              <NavBtn view="lgaLogo" label="LGA Logo" />
            </nav>
          </div>
        </div>
      )}

      {/* ===== MAIN BODY ===== */}
      <main className="min-w-0 flex-1 p-3 pt-16 sm:px-6 sm:pb-6 sm:pt-16 md:pt-6">
        {activeView === "dashboard" && (
          <AdminScreen
            onOpenFilter={() => setActiveView("dashboardWithFilter")}
          />
        )}
        {activeView === "dashboardWithFilter" && (
          <DashboardWithFilter onBack={() => setActiveView("dashboard")} />
        )}
        {activeView === "registerOfficial" && <OfficialSignUp />}
        {activeView === "downloadReport" && <DownloadReport />}
        {activeView === "auditLogs" && <AuditLogs />}
        {activeView === "fees" && <Fees />}
        {activeView === "lgaLogo" && (
          <LgaLogo lga={lga} requestId={lgaLogoRequestId} />
        )}
      </main>
    </div>
  );
};

export default AdminSpec;
