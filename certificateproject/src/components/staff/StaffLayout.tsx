import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, LogOut, Menu, X } from "lucide-react";
import StateLogo from "@/images/owode.jpeg";
import { useUser } from "@/context/userContext";
import { useSignOut } from "@/hooks/useSignOut";
import { getRole } from "@/lib/session";
import { isActive, navFor, type NavItem } from "./nav";
import { Avatar } from "./ui";

interface StaffLayoutProps {
  title: string;
  description?: ReactNode;
  /** Buttons on the right of the page header. */
  actions?: ReactNode;
  /** Shows a back link above the title. */
  back?: { to: string; label: string };
  children: ReactNode;
}

const NavLinks = ({ items, onNavigate }: { items: NavItem[]; onNavigate: () => void }) => {
  const { pathname, search } = useLocation();
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const active = isActive(item, pathname, search);
        return (
          <li key={item.to}>
            <Link
              to={item.to}
              state={item.state}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active ? "bg-green-50 text-green-800" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              {active && <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-green-600" aria-hidden="true" />}
              <item.icon
                className={`h-[18px] w-[18px] shrink-0 ${active ? "text-green-600" : "text-gray-400 group-hover:text-gray-600"}`}
                aria-hidden="true"
              />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
};

/**
 * Shell for every staff screen (LGA officials and super admins): a sidebar with the sections and
 * the signed-in account (with log out) always in view, and a pinned header with the page title.
 */
const StaffLayout = ({ title, description, actions, back, children }: StaffLayoutProps) => {
  const { user } = useUser();
  const signOut = useSignOut();
  const { pathname, search } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const role = getRole(user);
  const staffRole = role === "super_admin" ? "super_admin" : "admin";
  const lga = user && "lga" in user ? String(user.lga ?? "") : "";
  const name = user ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() : "";
  const roleLabel = staffRole === "super_admin" ? "Super admin" : lga ? `${lga} official` : "LGA official";
  const nav = navFor(staffRole, lga);

  // Close the drawer when the page changes, and on Escape.
  const [lastPage, setLastPage] = useState(pathname + search);
  if (lastPage !== pathname + search) {
    setLastPage(pathname + search);
    setDrawerOpen(false);
  }
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 pb-6 pt-6">
        <img src={StateLogo} alt="" className="h-10 w-10 rounded-full ring-1 ring-gray-200" />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold text-gray-900">Obafemi Owode</p>
          <p className="text-xs text-gray-500">Certificate staff portal</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3" aria-label="Staff sections">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Menu</p>
        <NavLinks items={nav.main} onNavigate={() => setDrawerOpen(false)} />
        <p className="px-3 pb-2 pt-6 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Account</p>
        <NavLinks items={nav.account} onNavigate={() => setDrawerOpen(false)} />
      </nav>

      <div className="border-t border-gray-100 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
          <Avatar name={name} size="sm" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-semibold capitalize text-gray-900">{name || "Staff"}</p>
            <p className="truncate text-xs text-gray-500">{roleLabel}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            title="Log out"
            aria-label="Log out"
            className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f9f7] font-normal text-gray-900 antialiased">
      {/* Desktop sidebar: fixed, so the account and log out never scroll away. */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-gray-200/80 bg-white lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <aside
            className="relative h-full w-72 max-w-[85%] bg-white shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
          >
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-6 rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-gray-200/80 bg-white/85 backdrop-blur-md">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="-ml-1 rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 flex-1 items-center gap-2 lg:hidden">
              <img src={StateLogo} alt="" className="h-7 w-7 rounded-full" />
              <span className="truncate text-sm font-semibold">Obafemi Owode</span>
            </div>
            <p className="hidden flex-1 text-sm text-gray-500 lg:block">
              {new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
            <div className="hidden items-center gap-2.5 lg:flex">
              <div className="text-right leading-tight">
                <p className="text-sm font-semibold capitalize text-gray-900">{name || "Staff"}</p>
                <p className="text-xs text-gray-500">{roleLabel}</p>
              </div>
              <Avatar name={name} size="sm" />
            </div>
            <button
              type="button"
              onClick={signOut}
              title="Log out"
              aria-label="Log out"
              className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600 lg:hidden"
            >
              <LogOut className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {back && (
            <Link
              to={back.to}
              className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition hover:text-green-700"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {back.label}
            </Link>
          )}
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-[28px]">{title}</h1>
              {description && <p className="mt-1 text-sm text-gray-500 sm:text-[15px]">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
};

export default StaffLayout;
