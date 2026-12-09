import { useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, LogOut, Menu, X } from "lucide-react";
import StateLogo from "@/images/owode.jpeg";
import { useUser } from "@/context/userContext";
import { useSignOut } from "@/hooks/useSignOut";
import type { SessionUser } from "@/lib/session";

const initialsOf = (user: SessionUser | null) =>
  user ? `${user.firstName?.charAt(0) ?? ""}${user.lastName?.charAt(0) ?? ""}`.toUpperCase() || "?" : "?";

const isVerified = (user: SessionUser | null) => Boolean(user && "state" in user && user.state === "verified");

/** Top bar for signed-in applicants: LGA name, account status, change password and sign out. */
const ApplicantHeader = () => {
  const { user } = useUser();
  const signOut = useSignOut();
  const [menuOpen, setMenuOpen] = useState(false);
  const verified = isVerified(user);

  const avatar = (
    <div
      className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 text-gray-700 font-semibold uppercase"
      aria-label={user ? `${user.firstName} ${user.lastName}` : "Account"}
    >
      {initialsOf(user)}
    </div>
  );

  const signOutButton = (
    <button
      type="button"
      onClick={signOut}
      aria-label="Sign out"
      className="text-gray-600 hover:text-[#11860F]"
    >
      <LogOut className="w-5 h-5" />
    </button>
  );

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between px-6 sm:px-8 py-4 bg-white shadow-sm">
      <Link to="/dashboard" className="flex items-center gap-3">
        <img src={StateLogo} alt="State Logo" className="w-10 h-10" />
        <span className="text-base sm:text-lg font-semibold text-[#475467]">Obafemi Owode Local Government</span>
      </Link>

      <div className="hidden md:flex items-center gap-5">
        <Link
          to="/change-password"
          className="flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:border-[#11860F] hover:text-[#11860F]"
        >
          <KeyRound className="h-4 w-4" />
          Change password
        </Link>
        {signOutButton}
        <div className="flex items-center gap-2">
          <span
            className={`text-xs font-semibold px-2 py-1 rounded-full ${
              verified ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
            }`}
          >
            {verified ? "Verified" : "Unverified"}
          </span>
          {avatar}
        </div>
      </div>

      <div className="md:hidden flex items-center">
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="applicant-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {menuOpen && (
        <div
          id="applicant-menu"
          className="absolute top-full right-4 bg-white border border-gray-200 rounded-lg shadow-lg mt-2 p-4 flex flex-col items-center gap-4 w-44 z-50 md:hidden"
        >
          <Link
            to="/change-password"
            className="flex items-center gap-2 whitespace-nowrap text-sm font-medium text-gray-700 hover:text-[#11860F]"
          >
            <KeyRound className="h-4 w-4" />
            Change password
          </Link>
          {signOutButton}
          {avatar}
        </div>
      )}
    </header>
  );
};

export default ApplicantHeader;
