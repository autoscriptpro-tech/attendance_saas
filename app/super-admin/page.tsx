import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { audit_logs, tenants as tenantsTable, users as usersTable } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { isSuperAdminEmail } from "@/lib/auth-config";
import { TenantWithAdminEmail } from "@/types/database.types";
import { formatDate, isDateExpired } from "@/lib/utils";
import CreateTenantModal from "@/components/CreateTenantModal";
import TenantTable from "@/components/TenantTable";
import { Shield, Building2, CheckCircle2, AlertTriangle, LogOut } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const user = await getSessionUser();

  if (!user || (user.role !== "super_admin" && !isSuperAdminEmail(user.email))) {
    redirect("/login?error=unauthorized_admin");
  }

  const db = getDb();
  const [tenantsData, usersData, recentAudits] = await Promise.all([
    db.select().from(tenantsTable).orderBy(desc(tenantsTable.created_at)),
    db.select({ id: usersTable.id, email: usersTable.email }).from(usersTable),
    db.select().from(audit_logs).orderBy(desc(audit_logs.created_at)).limit(25),
  ]);

  const userMap = new Map<string, string>();
  for (const u of usersData) {
    userMap.set(u.id, u.email);
  }

  const tenants: TenantWithAdminEmail[] = tenantsData.map((t) => ({
    ...t,
    admin_email: t.admin_user_id ? userMap.get(t.admin_user_id) || null : null,
  }));

  const totalTenants = tenants.length;
  const expiredTenants = tenants.filter((t) => isDateExpired(t.valid_until)).length;
  const activeTenants = totalTenants - expiredTenants;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navigation */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base tracking-tight text-white">
                  Super Admin Console
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Root Admin
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Single Domain Multi-Tenant Provisioning &amp; Subscriptions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <div className="text-xs font-medium text-slate-300">{user.email}</div>
              <div className="text-[11px] text-slate-500">Super Administrator</div>
            </div>

            <form action="/auth/signout" method="POST">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                title="Sign out of Super Admin"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Metric Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Total Tenants
              </p>
              <h3 className="text-3xl font-bold text-white mt-1.5">{totalTenants}</h3>
              <p className="text-xs text-slate-500 mt-1">Registered organization portals</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Building2 className="w-6 h-6" />
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-emerald-400">
                Active Subscriptions
              </p>
              <h3 className="text-3xl font-bold text-white mt-1.5">{activeTenants}</h3>
              <p className="text-xs text-slate-500 mt-1">Valid access with future expiry</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-rose-400">
                Expired Subscriptions
              </p>
              <h3 className="text-3xl font-bold text-white mt-1.5">{expiredTenants}</h3>
              <p className="text-xs text-slate-500 mt-1">Blocked / Awaiting renewal</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Tenant Management Section */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">Client Tenant Organizations</h2>
              <p className="text-xs text-slate-400">
                Manage custom license dates, provision new accounts, and monitor tenant subscriptions.
              </p>
            </div>
            <CreateTenantModal />
          </div>

          {/* Table */}
          <TenantTable tenants={tenants} />
        </div>

        {/* Platform Audit Trail */}
        <div className="space-y-3">
          <div>
            <h2 className="text-lg font-bold text-white">Platform Audit Trail</h2>
            <p className="text-xs text-slate-400">
              Recent license changes, tenant provisioning, and scheduled backup events.
            </p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/60 border-b border-slate-800 text-[11px] uppercase font-semibold text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Timestamp</th>
                    <th className="px-5 py-3">Actor</th>
                    <th className="px-5 py-3">Action</th>
                    <th className="px-5 py-3">Target</th>
                    <th className="px-5 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {recentAudits.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-6 text-center text-slate-500">
                        No audit events recorded yet.
                      </td>
                    </tr>
                  ) : (
                    recentAudits.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-800/30">
                        <td className="px-5 py-3 whitespace-nowrap text-slate-400">
                          {formatDate(log.created_at)}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap font-medium text-slate-200">
                          {log.actor_email}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 font-mono text-[11px] text-indigo-300">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap text-white font-medium">
                          {log.target || "—"}
                        </td>
                        <td className="px-5 py-3 text-slate-400 max-w-md truncate">
                          {log.details || "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
