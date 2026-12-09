import {
  Award,
  FileDown,
  FileText,
  FilePlus2,
  ImageIcon,
  LayoutDashboard,
  PenLine,
  ScrollText,
  Settings,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/session";

export interface NavItem {
  label: string;
  icon: LucideIcon;
  /** Path plus query, e.g. "/adminspec?view=fees". */
  to: string;
  /** Extra state for the link (the signatures page reads the LGA from it). */
  state?: unknown;
  /** Other paths that belong to this section, e.g. a detail page. A trailing "/" matches the prefix. */
  also?: string[];
}

export const SETTINGS_PATH = "/staff/settings";
export const APPLICANT_SETTINGS_PATH = "/settings";

const SETTINGS: NavItem = { label: "Settings", icon: Settings, to: SETTINGS_PATH };

/** Sidebar sections per role. */
export const navFor = (role: Role, lga: string): { main: NavItem[]; account: NavItem[] } =>
  role === "applicant"
    ? {
        main: [
          { label: "Dashboard", icon: LayoutDashboard, to: "/dashboard", also: ["/certificate-request"] },
          { label: "New application", icon: FilePlus2, to: "/application", also: ["/application/"] },
        ],
        account: [{ label: "Settings", icon: Settings, to: APPLICANT_SETTINGS_PATH, also: ["/request-email-verify"] }],
      }
    : role === "super_admin"
    ? {
        main: [
          { label: "Overview", icon: LayoutDashboard, to: "/adminspec" },
          { label: "Staff", icon: Users, to: "/adminspec?view=staff" },
          { label: "Register official", icon: UserPlus, to: "/adminspec?view=registerOfficial" },
          { label: "Reports", icon: FileDown, to: "/adminspec?view=downloadReport" },
          { label: "Audit logs", icon: ScrollText, to: "/adminspec?view=auditLogs" },
          { label: "Fees", icon: Wallet, to: "/adminspec?view=fees" },
          { label: "LGA logo", icon: ImageIcon, to: "/adminspec?view=lgaLogo" },
        ],
        account: [SETTINGS],
      }
    : {
        main: [
          { label: "Applications", icon: FileText, to: "/officialscreen", also: ["/approveapplications"] },
          { label: "Certificates", icon: Award, to: "/officialscreen?tab=certificates" },
          { label: "Signatures", icon: PenLine, to: "/signatures", state: { lga } },
        ],
        account: [SETTINGS],
      };

/** True when `to` (path + query) is the page currently shown. */
export const isActive = ({ to, also = [] }: Pick<NavItem, "to" | "also">, pathname: string, search: string) => {
  if (also.some((path) => (path.endsWith("/") ? pathname.startsWith(path) : pathname === path))) return true;
  const [path, query = ""] = to.split("?");
  if (path !== pathname) return false;
  const want = new URLSearchParams(query);
  const have = new URLSearchParams(search);
  // The link with no query owns the page's default view (no ?view= / ?tab=).
  const keys = new Set([...want.keys(), "view", "tab"]);
  if (path === "/application") return true; // new or editing: both are the application form
  return [...keys].every((key) => (want.get(key) ?? "") === (have.get(key) ?? ""));
};
