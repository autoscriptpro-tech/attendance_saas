import { redirect } from "next/navigation";
import { and, count, desc, eq, gte } from "drizzle-orm";
import { getDb } from "@/db";
import { attendance_logs, members as membersTable } from "@/db/schema";
import { getTenantContext } from "@/lib/tenant-auth";
import { isMailerConfigured } from "@/lib/mailer";
import MemberTable from "@/components/MemberTable";
import ExpiryAlertsCard from "@/components/ExpiryAlertsCard";
import { Users, UserCheck, CalendarCheck, Camera, CalendarRange } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const ctx = await getTenantContext();

  if (!ctx) {
    redirect("/login?error=no_tenant_assigned");
  }
  if (ctx.isStaff) {
    redirect("/dashboard/scanner");
  }

  const { tenant } = ctx;
  const db = getDb();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [members, todayCountRows] = await Promise.all([
    db
      .select()
      .from(membersTable)
      .where(eq(membersTable.tenant_id, tenant.id))
      .orderBy(desc(membersTable.created_at)),
    db
      .select({ value: count() })
      .from(attendance_logs)
      .where(
        and(
          eq(attendance_logs.tenant_id, tenant.id),
          gte(attendance_logs.scanned_at, todayStart.toISOString())
        )
      ),
  ]);

  const todayScansCount = todayCountRows[0]?.value ?? 0;

  const totalMembers = members.length;
  const activeMembers = members.filter((m) => m.is_active).length;
  const activePct = totalMembers > 0 ? Math.round((activeMembers / totalMembers) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Welcome Hero Banner & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-slate-900 text-white p-6 rounded-2xl shadow-md">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/15 text-indigo-100 mb-2">
            {tenant.name} &bull; Organization Portal
          </span>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            Member Management
          </h2>
          <p className="text-xs sm:text-sm text-indigo-100/90 mt-1 max-w-2xl">
            Manage registered members, upload profile photos, print bulk QR badges, and monitor attendance in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/register"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-xl text-sm font-semibold transition-all whitespace-nowrap"
          >
            <CalendarRange className="w-4 h-4" />
            <span>Monthly Register</span>
          </Link>

          <Link
            href="/dashboard/scanner"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white hover:bg-indigo-50 text-indigo-700 rounded-xl text-sm font-bold shadow-sm transition-all whitespace-nowrap"
          >
            <Camera className="w-4 h-4" />
            <span>Launch QR Scanner</span>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 border-t-4 border-t-indigo-500 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Members
            </p>
            <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{totalMembers}</h3>
            <p className="text-xs text-slate-400 mt-1">Registered in Neon DB</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 border-t-4 border-t-emerald-500 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
              Active Members
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <h3 className="text-2xl sm:text-3xl font-bold text-slate-900">{activeMembers}</h3>
              <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                {activePct}%
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">Eligible for check-in</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 border-t-4 border-t-blue-500 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Today&apos;s Check-Ins
            </p>
            <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              {todayScansCount || 0}
            </h3>
            <p className="text-xs text-slate-400 mt-1">Scans recorded today</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
            <CalendarCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Expiring / Expired Members Alert Panel + WhatsApp Reminders */}
      <ExpiryAlertsCard
        members={members}
        tenantName={tenant.name}
        mailerConfigured={isMailerConfigured({
          user: tenant.smtp_email,
          pass: tenant.smtp_app_password,
        })}
      />

      {/* Members Table */}
      <MemberTable members={members} tenantName={tenant.name} />
    </div>
  );
}
