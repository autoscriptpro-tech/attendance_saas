import { redirect } from "next/navigation";
import { and, count, desc, eq, gte } from "drizzle-orm";
import { getDb } from "@/db";
import { attendance_logs, members as membersTable } from "@/db/schema";
import { getTenantContext } from "@/lib/tenant-auth";
import { isMailerConfigured } from "@/lib/mailer";
import MemberTable from "@/components/MemberTable";
import ExpiryAlertsCard from "@/components/ExpiryAlertsCard";
import { Users, UserCheck, CalendarCheck, Camera } from "lucide-react";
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

  return (
    <div className="space-y-8">
      {/* Welcome Banner & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Member Management
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage your organization&apos;s registered members, generate QR identity passes, and configure registration numbers.
          </p>
        </div>

        <Link
          href="/dashboard/scanner"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-indigo-600/20 transition-all cursor-pointer whitespace-nowrap"
        >
          <Camera className="w-4 h-4" />
          <span>Launch QR Scanner</span>
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Total Members
            </p>
            <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{totalMembers}</h3>
            <p className="text-xs text-slate-400 mt-1">Registered in database</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-600">
              Active Members
            </p>
            <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{activeMembers}</h3>
            <p className="text-xs text-slate-400 mt-1">Eligible for check-in</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-blue-600">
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
        mailerConfigured={isMailerConfigured()}
      />

      {/* Members Table */}
      <MemberTable members={members} tenantName={tenant.name} />
    </div>
  );
}
