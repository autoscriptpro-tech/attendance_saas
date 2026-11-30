"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Users,
  Camera,
  UserCheck,
  ClipboardList,
  CalendarRange,
  Settings,
} from "lucide-react";

const ALL_NAV_ITEMS = [
  { href: "/dashboard", label: "Members", mobileLabel: "Members", icon: Users, adminOnly: true },
  { href: "/dashboard/scanner", label: "QR Scanner", mobileLabel: "Scanner", icon: Camera, adminOnly: false },
  { href: "/dashboard/profile", label: "Student Profile", mobileLabel: "Profile", icon: UserCheck, adminOnly: false },
  { href: "/dashboard/logs", label: "Attendance Logs", mobileLabel: "Logs", icon: ClipboardList, adminOnly: true },
  { href: "/dashboard/register", label: "Monthly Register", mobileLabel: "Register", icon: CalendarRange, adminOnly: true },
  { href: "/dashboard/settings", label: "Settings", mobileLabel: "Settings", icon: Settings, adminOnly: true },
];

export function DashboardSidebarNav({ isStaff = false }: { isStaff?: boolean }) {
  const pathname = usePathname();
  const items = ALL_NAV_ITEMS.filter((i) => !isStaff || !i.adminOnly);

  return (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${
              isActive
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25"
                : "text-slate-300 hover:text-white hover:bg-slate-800/80"
            }`}
          >
            <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-white" : "text-slate-400"}`} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardMobileBottomNav({ isStaff = false }: { isStaff?: boolean }) {
  const pathname = usePathname();
  const items = ALL_NAV_ITEMS.filter((i) => !isStaff || !i.adminOnly);

  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1 py-1.5 flex items-center justify-around shadow-lg no-print">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 px-2 rounded-xl text-[10px] font-semibold transition-colors min-w-0 ${
              isActive
                ? "text-indigo-700 bg-indigo-50"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Icon className={`w-4 h-4 ${isActive ? "text-indigo-600" : ""}`} />
            <span className="truncate">{item.mobileLabel}</span>
          </Link>
        );
      })}
    </nav>
  );
}
