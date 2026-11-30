"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Users, Camera, UserCheck, ClipboardList, CalendarRange, Settings } from "lucide-react";

const ALL_NAV_ITEMS = [
  { href: "/dashboard", label: "Members", mobileLabel: "Members", icon: Users, adminOnly: true },
  { href: "/dashboard/scanner", label: "QR Scanner", mobileLabel: "Scanner", icon: Camera, adminOnly: false },
  { href: "/dashboard/profile", label: "Student Profile", mobileLabel: "Profile", icon: UserCheck, adminOnly: false },
  { href: "/dashboard/logs", label: "Attendance Logs", mobileLabel: "Logs", icon: ClipboardList, adminOnly: true },
  { href: "/dashboard/register", label: "Register", mobileLabel: "Register", icon: CalendarRange, adminOnly: true },
  { href: "/dashboard/settings", label: "Settings", mobileLabel: "Settings", icon: Settings, adminOnly: true },
];

export function DashboardDesktopNav({ isStaff = false }: { isStaff?: boolean }) {
  const pathname = usePathname();
  const items = ALL_NAV_ITEMS.filter((i) => !isStaff || !i.adminOnly);

  return (
    <nav className="hidden sm:flex items-center gap-1">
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
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
              isActive
                ? "bg-indigo-50 text-indigo-700 border border-indigo-200/80 shadow-2xs"
                : "text-slate-700 hover:text-indigo-600 hover:bg-slate-100"
            }`}
          >
            <Icon className={`w-4 h-4 ${isActive ? "text-indigo-600" : ""}`} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardMobileNav({ isStaff = false }: { isStaff?: boolean }) {
  const pathname = usePathname();
  const items = ALL_NAV_ITEMS.filter((i) => !isStaff || !i.adminOnly);

  return (
    <div className="sm:hidden flex items-center justify-around py-2.5 border-t border-slate-100 text-xs font-semibold">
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
            className={`flex items-center gap-1 py-1 px-2 rounded-lg transition-colors ${
              isActive
                ? "text-indigo-700 bg-indigo-50"
                : "text-slate-700 hover:text-indigo-600"
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{item.mobileLabel}</span>
          </Link>
        );
      })}
    </div>
  );
}
