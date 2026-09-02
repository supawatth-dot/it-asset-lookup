import {
  ArrowLeftRight,
  BarChart3,
  Boxes,
  FileSpreadsheet,
  LayoutDashboard,
  PackageCheck,
  Users,
  UserSquare2,
  Wrench,
  Layers,
  ClipboardList,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { UserRole } from "@prisma/client";
import { ROLE_ROUTES } from "@/lib/auth/rbac";

export type NavItem = {
  href: string;
  label: string;
  labelTh: string;
  icon: LucideIcon;
  section: "Overview" | "Operations" | "People" | "Administration";
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", labelTh: "แดชบอร์ด", icon: LayoutDashboard, section: "Overview" },
  { href: "/assets", label: "Asset Register", labelTh: "ทะเบียนทรัพย์สิน", icon: Boxes, section: "Overview" },
  { href: "/reports", label: "Reports", labelTh: "รายงาน", icon: BarChart3, section: "Overview" },
  { href: "/handover", label: "Handover", labelTh: "ส่งมอบอุปกรณ์", icon: PackageCheck, section: "Operations" },
  { href: "/return", label: "Return", labelTh: "รับคืนอุปกรณ์", icon: ArrowLeftRight, section: "Operations" },
  { href: "/repairs", label: "Repairs", labelTh: "งานซ่อม", icon: Wrench, section: "Operations" },
  { href: "/employees", label: "Employees", labelTh: "พนักงาน", icon: Users, section: "People" },
  { href: "/hr-workflow", label: "HR Workflow", labelTh: "กระบวนการ HR", icon: ClipboardList, section: "People" },
  { href: "/me", label: "My Assets", labelTh: "อุปกรณ์ของฉัน", icon: UserSquare2, section: "People" },
  { href: "/imports/topdesk", label: "TOPdesk Import", labelTh: "นำเข้า TOPdesk", icon: FileSpreadsheet, section: "Administration" },
  { href: "/settings/asset-kits", label: "Asset Kits", labelTh: "ชุดอุปกรณ์มาตรฐาน", icon: Layers, section: "Administration" },
];

export const NAV_SECTIONS = ["Overview", "Operations", "People", "Administration"] as const;

export function navItemsForRole(role: UserRole): NavItem[] {
  const allowed = new Set(ROLE_ROUTES[role]);
  return NAV_ITEMS.filter((item) => allowed.has(item.href));
}
