import { redirect } from "next/navigation";
import Link from "next/link";
import { getTenantContext } from "@/lib/tenant-auth";
import { getDaysRemaining, formatDateOnly } from "@/lib/utils";
import {
  QrCode,
  LogOut,
  Clock,
  ShieldCheck,
  AlertTriangle,
  BookOpen,
} from "lucide-react";
import {
  DashboardSidebarNav,
  DashboardMobileBottomNav,
} from "@/components/DashboardNav";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getTenantContext();

  if (!ctx) {
    redirect("/login?error=no_tenant_assigned");
  }

  const { user, tenant, isStaff } = ctx;

  const daysRemaining = getDaysRemaining(tenant.valid_until);
  const isExpired = daysRemaining <= 0;

  if (isExpired) {
    redirect("/expired");
  }

  const isExpiringSoon = daysRemaining <= 5;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-slate-950 text-slate-100 border-r border-slate-800 z-40 no-print">
        {/* Org Brand */}
        <div className="px-5 py-5 border-b border-slate-800/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30 flex-shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-white text-base leading-tight truncate">
              {tenant.name}
            </h1>
            <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
              <span className="truncate">Multi-Tenant Portal</span>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <DashboardSidebarNav isStaff={isStaff} />

        {/* Sidebar Footer: Subscription & User */}
        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
              <Clock className="w-3.5 h-3.5" />
              <span>{daysRemaining}d remaining</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Valid until {formatDateOnly(tenant.valid_until)}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {user.email}
              </div>
              <div className="text-[10px] text-slate-400">
                {isStaff ? "Scanner Staff" : "Tenant Administrator"}
              </div>
            </div>

            <form action="/auth/signout" method="POST">
              <button
                type="submit"
                className="p-2 rounded-xl border border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Right Workspace Column (Full Desktop Width) */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Expiry Warning Banner */}
        {isExpiringSoon && (
          <div className="bg-amber-500 text-amber-950 px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 border-b border-amber-600/30 no-print">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>
              Notice: Your organization subscription expires in {daysRemaining} days (on{" "}
              {formatDateOnly(tenant.valid_until)}). Please contact admin to renew.
            </span>
          </div>
        )}

        {/* Mobile Top Bar */}
        <header className="lg:hidden bg-white border-b border-slate-200 sticky top-0 z-30 px-4 h-14 flex items-center justify-between no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center flex-shrink-0">
              <QrCode className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-slate-900 text-sm truncate">
                {tenant.name}
              </div>
              <div className="text-[10px] text-emerald-700 font-semibold">
                {daysRemaining}d left
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/docs"
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
              title="Documentation"
            >
              <BookOpen className="w-4 h-4" />
            </Link>
            <form action="/auth/signout" method="POST">
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </form>
          </div>
        </header>

        {/* Main Content (Full Desktop Width) */}
        <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-8">
          {children}
        </main>

        {/* Footer */}
        <footer className="hidden lg:block bg-white border-t border-slate-200 py-3.5 px-8 text-xs text-slate-400 no-print">
          <div className="flex items-center justify-between">
            <span>
              {tenant.name} &bull; Powered by AttendanceTracker SaaS
            </span>
            <Link href="/docs" className="hover:text-indigo-600 font-medium">
              Documentation
            </Link>
          </div>
        </footer>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <DashboardMobileBottomNav isStaff={isStaff} />
    </div>
  );
}
