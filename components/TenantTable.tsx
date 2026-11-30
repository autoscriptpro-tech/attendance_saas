"use client";

import { useState } from "react";
import { TenantWithAdminEmail } from "@/types/database.types";
import { formatDate, getDaysRemaining, isDateExpired } from "@/lib/utils";
import {
  extendTenantValidity,
  setTenantLicenseDate,
  toggleTenantCheckout,
  resetTenantAdminPassword,
  revokeTenantLicense,
  deleteTenant,
} from "@/app/super-admin/actions";
import {
  Search,
  CalendarPlus,
  CalendarCog,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Building,
  Mail,
  Clock,
  X,
  Ban,
  Trash2,
  Calendar,
} from "lucide-react";

interface TenantTableProps {
  tenants: TenantWithAdminEmail[];
}

export default function TenantTable({ tenants }: TenantTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "expiring" | "expired"
  >("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [editingTenant, setEditingTenant] = useState<TenantWithAdminEmail | null>(
    null
  );
  const [customDateInput, setCustomDateInput] = useState("");
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    if (type === "success") {
      setTimeout(() => setNotification(null), 4000);
    }
  };

  const filteredTenants = tenants.filter((tenant) => {
    const term = searchTerm.toLowerCase();
    const nameMatch = tenant.name.toLowerCase().includes(term);
    const emailMatch = tenant.admin_email?.toLowerCase().includes(term);
    if (!nameMatch && !emailMatch) return false;

    const expired = isDateExpired(tenant.valid_until);
    const daysLeft = getDaysRemaining(tenant.valid_until);

    if (statusFilter === "expired") return expired;
    if (statusFilter === "expiring") return !expired && daysLeft <= 7;
    if (statusFilter === "active") return !expired;
    return true;
  });

  const openLicenseModal = (tenant: TenantWithAdminEmail) => {
    setEditingTenant(tenant);
    const datePart = new Date(tenant.valid_until).toISOString().split("T")[0];
    setCustomDateInput(datePart);
  };

  const handleExtend = async (
    tenantId: string,
    tenantName: string,
    days: number
  ) => {
    setUpdatingId(tenantId);
    setNotification(null);

    const result = await extendTenantValidity(tenantId, days);
    setUpdatingId(null);

    if (result.success) {
      showToast(
        "success",
        `Extended license by +${days} days for "${tenantName}".`
      );
      if (editingTenant?.id === tenantId && result.newValidUntil) {
        setCustomDateInput(
          new Date(result.newValidUntil).toISOString().split("T")[0]
        );
      }
    } else {
      showToast("error", result.error || "Failed to extend license.");
    }
  };

  const handleSaveCustomDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTenant || !customDateInput) return;

    setUpdatingId(editingTenant.id);
    const result = await setTenantLicenseDate(editingTenant.id, customDateInput);
    setUpdatingId(null);

    if (result.success) {
      showToast(
        "success",
        `Updated custom license date for "${editingTenant.name}" to ${customDateInput}.`
      );
      setEditingTenant(null);
    } else {
      showToast("error", result.error || "Failed to update license date.");
    }
  };

  const handleToggleCheckout = async (tenant: TenantWithAdminEmail) => {
    setUpdatingId(tenant.id);
    const nextValue = !tenant.enable_checkout;
    const result = await toggleTenantCheckout(tenant.id, nextValue);
    setUpdatingId(null);

    if (result.success) {
      setEditingTenant({ ...tenant, enable_checkout: nextValue });
      showToast(
        "success",
        `${nextValue ? "Enabled" : "Disabled"} Check-In / Check-Out for "${tenant.name}".`
      );
    } else {
      showToast("error", result.error || "Failed to update checkout setting.");
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTenant || !newPasswordInput) return;

    setUpdatingId(editingTenant.id);
    const result = await resetTenantAdminPassword(
      editingTenant.id,
      newPasswordInput
    );
    setUpdatingId(null);

    if (result.success) {
      setNewPasswordInput("");
      showToast(
        "success",
        `Reset admin password for "${editingTenant.name}".`
      );
    } else {
      showToast("error", result.error || "Failed to reset password.");
    }
  };

  const handleRevoke = async (tenant: TenantWithAdminEmail) => {
    if (
      !window.confirm(
        `Immediately expire license for "${tenant.name}"? Their portal will be locked.`
      )
    ) {
      return;
    }

    setUpdatingId(tenant.id);
    const result = await revokeTenantLicense(tenant.id);
    setUpdatingId(null);

    if (result.success) {
      showToast("success", `License paused/expired for "${tenant.name}".`);
      setEditingTenant(null);
    } else {
      showToast("error", result.error || "Failed to revoke license.");
    }
  };

  const handleDelete = async (tenant: TenantWithAdminEmail) => {
    if (
      !window.confirm(
        `PERMANENTLY delete "${tenant.name}" and all its members/logs? This cannot be undone.`
      )
    ) {
      return;
    }

    setUpdatingId(tenant.id);
    const result = await deleteTenant(tenant.id);
    setUpdatingId(null);

    if (result.success) {
      showToast("success", `Deleted tenant "${tenant.name}".`);
      setEditingTenant(null);
    } else {
      showToast("error", result.error || "Failed to delete tenant.");
    }
  };

  const previewDays = customDateInput
    ? Math.ceil(
        (new Date(`${customDateInput}T23:59:59.000Z`).getTime() - Date.now()) /
          (1000 * 60 * 60 * 24)
      )
    : 0;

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

      {/* Search & Filter Header */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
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

          <div className="inline-flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs font-semibold">
            {(
              [
                { id: "all", label: "All" },
                { id: "active", label: "Active" },
                { id: "expiring", label: "Expiring ≤7d" },
                { id: "expired", label: "Expired" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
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
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-slate-500 text-sm"
                  >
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
                      className="hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700/60 flex items-center justify-center text-indigo-400">
                            <Building className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-white">
                                {tenant.name}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                  tenant.enable_checkout
                                    ? "bg-indigo-500/15 text-indigo-300 border-indigo-500/30"
                                    : "bg-slate-800 text-slate-400 border-slate-700"
                                }`}
                              >
                                {tenant.enable_checkout ? "In / Out" : "In Only"}
                              </span>
                            </div>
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
                            Active ({daysLeft} {daysLeft === 1 ? "day" : "days"}{" "}
                            left)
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
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => openLicenseModal(tenant)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600/15 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 text-xs font-semibold transition-all cursor-pointer"
                            title="Set exact custom license date or manage subscription"
                          >
                            <CalendarCog className="w-3.5 h-3.5" />
                            <span>Set License</span>
                          </button>

                          <button
                            onClick={() =>
                              handleExtend(tenant.id, tenant.name, 30)
                            }
                            disabled={updatingId === tenant.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-all cursor-pointer disabled:opacity-50"
                            title="Quickly add 30 days"
                          >
                            {updatingId === tenant.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CalendarPlus className="w-3.5 h-3.5 text-indigo-400" />
                            )}
                            <span>+30d</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Custom License Modal */}
      {editingTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">
                  Manage License — {editingTenant.name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {editingTenant.admin_email || "No admin email"}
                </p>
              </div>
              <button
                onClick={() => setEditingTenant(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Custom Date Form */}
            <form onSubmit={handleSaveCustomDate} className="space-y-3">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Custom License Expiration Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 absolute left-3.5 top-3 text-slate-500 pointer-events-none" />
                <input
                  type="date"
                  value={customDateInput}
                  onChange={(e) => setCustomDateInput(e.target.value)}
                  required
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 [color-scheme:dark]"
                />
              </div>
              {customDateInput && (
                <p className="text-xs text-slate-400">
                  {previewDays > 0 ? (
                    <span className="text-emerald-400">
                      Active for {previewDays} day{previewDays === 1 ? "" : "s"}{" "}
                      from now
                    </span>
                  ) : (
                    <span className="text-rose-400">
                      This date is in the past (license will be marked Expired)
                    </span>
                  )}
                </p>
              )}

              <button
                type="submit"
                disabled={updatingId === editingTenant.id}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {updatingId === editingTenant.id && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                <span>Save Custom License Date</span>
              </button>
            </form>

            {/* Quick Duration Presets */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Quick Extend
              </p>
              <div className="grid grid-cols-4 gap-2">
                {[7, 30, 90, 365].map((d) => (
                  <button
                    key={d}
                    type="button"
                    disabled={updatingId === editingTenant.id}
                    onClick={() =>
                      handleExtend(editingTenant.id, editingTenant.name, d)
                    }
                    className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
                  >
                    +{d === 365 ? "1 Yr" : `${d}d`}
                  </button>
                ))}
              </div>
            </div>

            {/* Check-In / Check-Out Feature Flag */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-200">
                  Check-In / Check-Out Mode
                </p>
                <p className="text-[11px] text-slate-400">
                  {editingTenant.enable_checkout
                    ? "Tracks both In-Time and Out-Time"
                    : "In-Time only (default)"}
                </p>
              </div>
              <button
                type="button"
                disabled={updatingId === editingTenant.id}
                onClick={() => handleToggleCheckout(editingTenant)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  editingTenant.enable_checkout
                    ? "bg-indigo-600 border-indigo-500 text-white"
                    : "bg-slate-800 border-slate-700 text-slate-300 hover:text-white"
                }`}
              >
                {editingTenant.enable_checkout ? "Enabled" : "Disabled"}
              </button>
            </div>

            {/* Reset Admin Password */}
            <form
              onSubmit={handleResetPassword}
              className="pt-3 border-t border-slate-800 space-y-2"
            >
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Reset Admin Password
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  minLength={6}
                  required
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  placeholder="New password (6+ chars)"
                  className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={updatingId === editingTenant.id}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-indigo-600 border border-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </form>

            {/* Danger / Pause Controls */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={updatingId === editingTenant.id}
                onClick={() => handleRevoke(editingTenant)}
                className="flex-1 py-2 px-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Expire Now</span>
              </button>

              <button
                type="button"
                disabled={updatingId === editingTenant.id}
                onClick={() => handleDelete(editingTenant)}
                className="flex-1 py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Tenant</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
