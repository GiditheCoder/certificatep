import {
  Award,
  FileDown,
  FileText,
  ImageIcon,
  LayoutDashboard,
  PenLine,
  ScrollText,
  Settings,
  UserPlus,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { StaffRole } from "@/types/api";

export interface NavItem {
  label: string;
  icon: LucideIcon;
  /** Path plus query, e.g. "/adminspec?view=fees". */
  to: string;
  /** Extra state for the link (the signatures page reads the LGA from it). */
  state?: unknown;
  /** Other paths that belong to this section, e.g. a detail page. */
  also?: string[];
}

export const SETTINGS_PATH = "/staff/settings";

const SETTINGS: NavItem = { label: "Settings", icon: Settings, to: SETTINGS_PATH };

/** Sidebar sections per staff role. */
export const navFor = (role: StaffRole, lga: string): { main: NavItem[]; account: NavItem[] } =>
  role === "super_admin"
    ? {
        main: [
          { label: "Overview", icon: LayoutDashboard, to: "/adminspec" },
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
  if (also.includes(pathname)) return true;
  const [path, query = ""] = to.split("?");
  if (path !== pathname) return false;
  const want = new URLSearchParams(query);
  const have = new URLSearchParams(search);
  // The link with no query owns the page's default view (no ?view= / ?tab=).
  const keys = new Set([...want.keys(), "view", "tab"]);
  return [...keys].every((key) => (want.get(key) ?? "") === (have.get(key) ?? ""));
};
