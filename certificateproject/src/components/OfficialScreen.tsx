import { useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, LogOut, Menu, PenLine, X } from "lucide-react";
import StateLogo from "../images/owode.jpeg";
import { useUser } from "@/context/userContext";
import { useSignOut } from "@/hooks/useSignOut";
import ApplicationsPanel from "@/components/official/ApplicationsPanel";
import CertificatesPanel from "@/components/official/CertificatesPanel";

type Tab = "applications" | "certificates";

/** An LGA official's home: applications to review and certificates issued. */
const OfficialScreen = () => {
  const { user } = useUser();
  const signOut = useSignOut();
  const [tab, setTab] = useState<Tab>("applications");
  const [menuOpen, setMenuOpen] = useState(false);
  const lga = user && "lga" in user ? String(user.lga ?? "") : "";
  const initials = user ? `${user.firstName?.charAt(0) ?? ""}${user.lastName?.charAt(0) ?? ""}`.toUpperCase() || "?" : "?";

  const actions = (
    <>
      <Link
        to="/signatures"
        state={{ lga }}
        className="flex items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
      >
        <PenLine className="h-4 w-4" aria-hidden="true" />
        Signatures
      </Link>
      <Link
        to="/officialchangepassword"
        className="flex items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
      >
        <KeyRound className="h-4 w-4" aria-hidden="true" />
        Change password
      </Link>
      <button
        type="button"
        onClick={signOut}
        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-gray-600 hover:text-[#11860F]"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Sign out
      </button>
    </>
  );

  return (
    <div className="min-h-screen bg-white p-6 text-gray-900">
      <header className="flex justify-between items-center border-b border-gray-200 pb-3 mb-6 relative">
        <div className="flex items-center space-x-2">
          <img src={StateLogo} alt="" className="w-8 h-8 rounded-full" />
          <span className="text-base sm:text-lg font-semibold text-[#475467]">Obafemi Owode Local Government</span>
        </div>

        <div className="hidden md:flex items-center gap-3">
          {actions}
          <span
            className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 text-gray-700 font-semibold"
            title={user ? `${user.firstName} ${user.lastName}` : undefined}
          >
            {initials}
          </span>
        </div>

        <button
          type="button"
          className="md:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
        {menuOpen && (
          <div className="absolute top-full right-0 z-50 mt-2 flex w-56 flex-col gap-2 rounded-lg border border-gray-200 bg-white p-4 shadow-lg md:hidden">
            {actions}
          </div>
        )}
      </header>

      <h1 className="text-2xl font-bold mb-1">Approval Dashboard</h1>
      <p className="mb-6 font-medium text-gray-600">
        Review and manage applications{lga ? ` for ${lga}` : ""}.
      </p>

      <div className="mb-6 flex gap-3 border-b border-gray-200" role="tablist">
        {(
          [
            ["applications", "Applications"],
            ["certificates", "Certificates"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`border-b-2 px-4 py-2 font-semibold ${
              tab === id ? "border-green-600 text-green-700" : "border-transparent text-gray-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "applications" ? <ApplicationsPanel /> : <CertificatesPanel />}
    </div>
  );
};

export default OfficialScreen;
