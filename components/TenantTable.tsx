"use client";

import { useState } from "react";
import { TenantWithAdminEmail } from "@/types/database.types";
import { formatDate, getDaysRemaining, isDateExpired } from "@/lib/utils";
import { extendTenantValidity } from "@/app/super-admin/actions";
import {
  Search,
  CalendarPlus,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Building,
  Mail,
  Clock,
} from "lucide-react";

interface TenantTableProps {
  tenants: TenantWithAdminEmail[];
}

export default function TenantTable({ tenants }: TenantTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const filteredTenants = tenants.filter((tenant) => {
    const term = searchTerm.toLowerCase();
    const nameMatch = tenant.name.toLowerCase().includes(term);
    const emailMatch = tenant.admin_email?.toLowerCase().includes(term);
    return nameMatch || emailMatch;
  });

  const handleExtend = async (tenantId: string, tenantName: string) => {
    setUpdatingId(tenantId);
    setNotification(null);

    const result = await extendTenantValidity(tenantId, 30);
    setUpdatingId(null);

    if (result.success) {
      setNotification({
        type: "success",
        message: `Successfully extended subscription by 30 days for "${tenantName}".`,
      });
      setTimeout(() => setNotification(null), 4000);
    } else {
      setNotification({
        type: "error",
        message: result.error || "Failed to extend subscription.",
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-xl text-sm flex items-center justify-between transition-all ${
            notification.type === "success"
              ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
              : "bg-rose-500/10 border border-rose-500/30 text-rose-300"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {notification.type === "success" ? (
              <CheckCircle className="w-4 h-4 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-xs underline hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search organizations or emails..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="text-xs text-slate-400">
          Showing {filteredTenants.length} of {tenants.length} tenants
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950/60 border-b border-slate-800 text-xs uppercase font-semibold text-slate-400 tracking-wider">
              <tr>
                <th className="px-6 py-4">Organization</th>
                <th className="px-6 py-4">Admin Email</th>
                <th className="px-6 py-4">Subscription Status</th>
                <th className="px-6 py-4">Valid Until</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500 text-sm">
                    No tenants found matching your query.
                  </td>
                </tr>
              ) : (
                filteredTenants.map((tenant) => {
                  const expired = isDateExpired(tenant.valid_until);
                  const daysLeft = getDaysRemaining(tenant.valid_until);

                  return (
                    <tr
                      key={tenant.id}
                      className="hover:bg-slate-850/50 transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700/60 flex items-center justify-center text-indigo-400">
                            <Building className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-white">{tenant.name}</div>
                            <div className="text-xs text-slate-500 font-mono">
                              ID: {tenant.id.slice(0, 8)}...
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-slate-300">
                          <Mail className="w-3.5 h-3.5 text-slate-500" />
                          <span>{tenant.admin_email || "N/A"}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        {expired ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                            Expired
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            Active ({daysLeft} {daysLeft === 1 ? "day" : "days"} left)
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-xs text-slate-300">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          <span>{formatDate(tenant.valid_until)}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <button
                          onClick={() => handleExtend(tenant.id, tenant.name)}
                          disabled={updatingId === tenant.id}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-indigo-600 hover:text-white border border-slate-700 hover:border-indigo-500 text-xs font-semibold text-slate-200 transition-all cursor-pointer disabled:opacity-50"
                          title="Add 30 days to this tenant's validity"
                        >
                          {updatingId === tenant.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CalendarPlus className="w-3.5 h-3.5 text-indigo-400" />
                          )}
                          <span>+30 Days</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
