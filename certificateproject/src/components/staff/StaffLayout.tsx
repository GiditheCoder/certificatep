import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, LayoutGrid, LogOut, X } from "lucide-react";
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
  /** "narrow" centres a single-column page such as a form. */
  width?: "wide" | "narrow";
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
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition outline-none ${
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
 * Shell for every signed-in screen (applicants, LGA officials and super admins): a sidebar with
 * the sections and the signed-in account (with log out) always in view, and a pinned header with
 * the page title. The menu follows the signed-in role.
 */
const StaffLayout = ({ title, description, actions, back, children, width = "wide" }: StaffLayoutProps) => {
  const { user } = useUser();
  const signOut = useSignOut();
  const { pathname, search } = useLocation();
  const [sheetOpen, setSheetOpen] = useState(false);

  const role = getRole(user) ?? "applicant";
  const applicant = role === "applicant";
  const lga = user && "lga" in user ? String(user.lga ?? "") : "";
  const name = user ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() : "";
  const verified = Boolean(user && "state" in user && user.state === "verified");
  const roleLabel = applicant
    ? verified
      ? "Verified applicant"
      : "Unverified account"
    : role === "super_admin"
      ? "Super admin"
      : lga
        ? `${lga} official`
        : "LGA official";
  const nav = navFor(role, lga);

  // Close the sheet when the page changes, and on Escape.
  const [lastPage, setLastPage] = useState(pathname + search);
  if (lastPage !== pathname + search) {
    setLastPage(pathname + search);
    setSheetOpen(false);
  }
  useEffect(() => {
    if (!sheetOpen) return undefined;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setSheetOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheetOpen]);

  // Phones: the first three sections sit in the bottom bar; "More" opens a sheet with all of them
  // plus the account and log out.
  const allItems = [...nav.main, ...nav.account];
  const barItems = allItems.slice(0, 3);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 pb-6 pt-6">
        <img src={StateLogo} alt="" className="h-10 w-10 rounded-full ring-1 ring-gray-200" />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold text-gray-900">Obafemi Owode</p>
          <p className="text-xs text-gray-500">{applicant ? "Certificate of Origin portal" : "Certificate staff portal"}</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3" aria-label="Sections">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Menu</p>
        <NavLinks items={nav.main} onNavigate={() => setSheetOpen(false)} />
        <p className="px-3 pb-2 pt-6 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Account</p>
        <NavLinks items={nav.account} onNavigate={() => setSheetOpen(false)} />
      </nav>

      <div className="border-t border-gray-100 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
          <Avatar name={name} size="sm" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-semibold capitalize text-gray-900">{name || (applicant ? "Applicant" : "Staff")}</p>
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

      {/* Phones: bottom sheet with every section and the account. */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-gray-900/30 backdrop-blur-[2px] animate-[fade-in_.2s_ease-out]"
            onClick={() => setSheetOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="absolute inset-x-2 bottom-2 max-h-[85vh] overflow-y-auto rounded-[28px] border border-white/60 bg-white/80 p-4 pb-5 shadow-[0_-8px_40px_rgba(16,24,40,0.18)] backdrop-blur-2xl backdrop-saturate-150 animate-[sheet-up_.28s_cubic-bezier(.2,.8,.2,1)]"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-gray-300/80" aria-hidden="true" />
            <div className="mb-4 flex items-center justify-between px-1">
              <p className="text-sm font-semibold text-gray-900">Menu</p>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close menu"
                className="rounded-full bg-gray-900/5 p-1.5 text-gray-500 hover:bg-gray-900/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="grid grid-cols-3 gap-2">
              {allItems.map((item) => {
                const active = isActive(item, pathname, search);
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      state={item.state}
                      onClick={() => setSheetOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex h-full flex-col items-center gap-2 rounded-2xl px-2 py-3.5 text-center text-xs font-medium transition outline-none ${
                        active
                          ? "bg-green-600 text-white shadow-md shadow-green-600/25"
                          : "bg-white/70 text-gray-700 ring-1 ring-gray-900/5 hover:bg-white"
                      }`}
                    >
                      <item.icon className="h-5 w-5" aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/70 p-3 ring-1 ring-gray-900/5">
              <Avatar name={name} size="sm" />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-sm font-semibold capitalize text-gray-900">{name || (applicant ? "Applicant" : "Staff")}</p>
                <p className="truncate text-xs text-gray-500">{roleLabel}</p>
              </div>
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Log out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Phones: floating glass bottom bar. */}
      <nav
        aria-label="Quick sections"
        className="fixed inset-x-3 bottom-3 z-40 rounded-[20px] border border-white/60 bg-white/70 p-1 shadow-[0_8px_30px_rgba(16,24,40,0.12)] backdrop-blur-xl backdrop-saturate-150 lg:hidden"
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="flex items-stretch">
          {barItems.map((item) => {
            const active = isActive(item, pathname, search);
            return (
              <li key={item.to} className="flex-1">
                <Link
                  to={item.to}
                  state={item.state}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center gap-0.5 rounded-[14px] px-1 py-1.5 text-[10px] leading-tight font-medium transition ${
                    active ? "bg-green-600 text-white shadow-md shadow-green-600/25" : "text-gray-500 hover:text-gray-900"
                  }`}
                >
                  <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  <span className="max-w-full truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
            <li className="flex-1">
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={sheetOpen}
                className={`flex w-full flex-col items-center gap-0.5 rounded-[14px] px-1 py-1.5 text-[10px] leading-tight font-medium transition ${
                  allItems.slice(barItems.length).some((item) => isActive(item, pathname, search))
                    ? "bg-green-600 text-white shadow-md shadow-green-600/25"
                    : "text-gray-500 hover:text-gray-900"
                }`}
              >
                <LayoutGrid className="h-[18px] w-[18px]" aria-hidden="true" />
                More
              </button>
            </li>
        </ul>
      </nav>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-gray-200/80 bg-white/85 backdrop-blur-md">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-2 lg:hidden">
              <img src={StateLogo} alt="" className="h-7 w-7 rounded-full" />
              <span className="truncate text-sm font-semibold">Obafemi Owode</span>
            </div>
            <p className="hidden flex-1 text-sm text-gray-500 lg:block">
              {new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
            <div className="hidden items-center gap-2.5 lg:flex">
              <div className="text-right leading-tight">
                <p className="text-sm font-semibold capitalize text-gray-900">{name || (applicant ? "Applicant" : "Staff")}</p>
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

        <main className={`mx-auto w-full px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-8 ${width === "narrow" ? "max-w-3xl" : "max-w-7xl"}`}>
          {back && (
            <Link
              to={back.to}
              className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition hover:text-green-700"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {back.label}
            </Link>
          )}
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-8 sm:gap-4">
            <div className="min-w-0">
              <h1 className="text-xl font-semibold tracking-tight text-gray-900 sm:text-[28px]">{title}</h1>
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
