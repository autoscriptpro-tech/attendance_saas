import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { tenants } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { getDaysRemaining, formatDateOnly } from "@/lib/utils";
import Link from "next/link";
import {
  QrCode,
  Users,
  Camera,
  ClipboardList,
  UserCheck,
  LogOut,
  Clock,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  const db = getDb();
  const [tenant] = await db
    .select({
      id: tenants.id,
      name: tenants.name,
      valid_until: tenants.valid_until,
    })
    .from(tenants)
    .where(eq(tenants.admin_user_id, user.id))
    .limit(1);

  if (!tenant) {
    redirect("/login?error=no_tenant_assigned");
  }

  const daysRemaining = getDaysRemaining(tenant.valid_until);
  const isExpired = daysRemaining <= 0;

  if (isExpired) {
    redirect("/expired");
  }

  const isExpiringSoon = daysRemaining <= 5;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800">
      {/* Expiry Warning Banner if <= 5 days */}
      {isExpiringSoon && (
        <div className="bg-amber-500 text-amber-950 px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 border-b border-amber-600/30">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>
            Notice: Your organization subscription expires in {daysRemaining} days (on{" "}
            {formatDateOnly(tenant.valid_until)}). Please contact admin to renew.
          </span>
        </div>
      )}

      {/* Main Top Navigation */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Organization Branding */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="font-bold text-slate-900 text-base leading-tight">
                    {tenant.name}
                  </h1>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Multi-Tenant Portal</span>
                  </div>
                </div>
              </div>

              {/* Subscription Pill */}
              <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  Valid until {formatDateOnly(tenant.valid_until)} ({daysRemaining}d left)
                </span>
              </div>
            </div>

            {/* Middle Nav Links */}
            <nav className="hidden sm:flex items-center gap-1">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:text-indigo-600 hover:bg-slate-100 transition-colors"
              >
                <Users className="w-4 h-4" />
                <span>Members</span>
              </Link>
              <Link
                href="/dashboard/scanner"
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:text-indigo-600 hover:bg-slate-100 transition-colors"
              >
                <Camera className="w-4 h-4" />
                <span>QR Scanner</span>
              </Link>
              <Link
                href="/dashboard/profile"
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:text-indigo-600 hover:bg-slate-100 transition-colors"
              >
                <UserCheck className="w-4 h-4" />
                <span>Student Profile</span>
              </Link>
              <Link
                href="/dashboard/logs"
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:text-indigo-600 hover:bg-slate-100 transition-colors"
              >
                <ClipboardList className="w-4 h-4" />
                <span>Attendance Logs</span>
              </Link>
            </nav>

            {/* Right: User / Logout */}
            <div className="flex items-center gap-3">
              <div className="hidden lg:block text-right">
                <div className="text-xs font-semibold text-slate-800">{user.email}</div>
                <div className="text-[10px] text-slate-500">Tenant Administrator</div>
              </div>

              <form action="/auth/signout" method="POST">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </form>
            </div>
          </div>

          {/* Mobile Tab Links */}
          <div className="sm:hidden flex items-center justify-around py-2.5 border-t border-slate-100 text-xs font-semibold">
            <Link
              href="/dashboard"
              className="flex items-center gap-1.5 text-slate-700 hover:text-indigo-600 py-1"
            >
              <Users className="w-4 h-4" />
              <span>Members</span>
            </Link>
            <Link
              href="/dashboard/scanner"
              className="flex items-center gap-1.5 text-slate-700 hover:text-indigo-600 py-1"
            >
              <Camera className="w-4 h-4" />
              <span>Scanner</span>
            </Link>
            <Link
              href="/dashboard/profile"
              className="flex items-center gap-1.5 text-slate-700 hover:text-indigo-600 py-1"
            >
              <UserCheck className="w-4 h-4" />
              <span>Profile</span>
            </Link>
            <Link
              href="/dashboard/logs"
              className="flex items-center gap-1.5 text-slate-700 hover:text-indigo-600 py-1"
            >
              <ClipboardList className="w-4 h-4" />
              <span>Logs</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Portal Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-400 no-print">
        {tenant.name} &bull; Powered by AttendanceTracker SaaS &bull; attendancetracker.autoscriptpro.in
      </footer>
    </div>
  );
}
