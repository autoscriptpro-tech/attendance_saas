"use client";

import { useState } from "react";
import type { AuditLog, StaffUser, Tenant } from "@/types/database.types";
import { formatDate } from "@/lib/utils";
import {
  updateTenantSchedule,
  createStaffUser,
  deleteStaffUser,
  toggleStaffStatus,
  runManualCloudBackup,
  sendTestAlertEmail,
  saveTenantSmtpConfig,
  clearTenantSmtpConfig,
  toggleStudentExpiryAlerts,
} from "@/app/dashboard/settings/actions";
import {
  CalendarDays,
  Users,
  CloudUpload,
  ShieldAlert,
  Plus,
  Trash2,
  Loader2,
  CheckCircle2,
  ExternalLink,
  X,
  Mail,
} from "lucide-react";

const WEEKDAYS = [
  { id: 0, label: "Sun" },
  { id: 1, label: "Mon" },
  { id: 2, label: "Tue" },
  { id: 3, label: "Wed" },
  { id: 4, label: "Thu" },
  { id: 5, label: "Fri" },
  { id: 6, label: "Sat" },
];

interface SettingsClientProps {
  tenant: Tenant;
  staffUsers: StaffUser[];
  auditLogs: AuditLog[];
  mailerConfigured: boolean;
}

export default function SettingsClient({
  tenant,
  staffUsers,
  auditLogs,
  mailerConfigured,
}: SettingsClientProps) {
  const [workingDays, setWorkingDays] = useState<number[]>(
    tenant.working_days || [1, 2, 3, 4, 5, 6]
  );
  const [holidays, setHolidays] = useState<string[]>(tenant.holidays || []);
  const [newHoliday, setNewHoliday] = useState("");
  const [savingSchedule, setSavingSchedule] = useState(false);

  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [creatingStaff, setCreatingStaff] = useState(false);

  const [backingUp, setBackingUp] = useState(false);
  const [sendingTestEmail, setSendingTestEmail] = useState(false);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [smtpEmail, setSmtpEmail] = useState(tenant.smtp_email || "");
  const [smtpPass, setSmtpPass] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);
  const [autoNotifyStudents, setAutoNotifyStudents] = useState(
    tenant.notify_members_before_expiry ?? true
  );
  const [backupUrl, setBackupUrl] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const toggleDay = (dayId: number) => {
    setWorkingDays((prev) =>
      prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId]
    );
  };

  const addHoliday = () => {
    if (!newHoliday || holidays.includes(newHoliday)) return;
    setHolidays((prev) => [...prev, newHoliday].sort());
    setNewHoliday("");
  };

  const removeHoliday = (date: string) => {
    setHolidays((prev) => prev.filter((d) => d !== date));
  };

  const handleSaveSchedule = async () => {
    setSavingSchedule(true);
    setMessage(null);
    const mergedHolidays =
      newHoliday && !holidays.includes(newHoliday)
        ? [...holidays, newHoliday].sort()
        : holidays;
    if (newHoliday && !holidays.includes(newHoliday)) {
      setHolidays(mergedHolidays);
      setNewHoliday("");
    }
    const res = await updateTenantSchedule(workingDays, mergedHolidays);
    setSavingSchedule(false);
    setMessage(
      res.success
        ? { type: "success", text: "Working days & holidays saved." }
        : { type: "error", text: res.error || "Failed to save schedule." }
    );
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingStaff(true);
    setMessage(null);
    const fd = new FormData();
    fd.set("email", staffEmail);
    fd.set("password", staffPassword);
    const res = await createStaffUser(fd);
    setCreatingStaff(false);
    if (res.success) {
      setStaffEmail("");
      setStaffPassword("");
      setMessage({ type: "success", text: "Staff scanner account created." });
    } else {
      setMessage({ type: "error", text: res.error || "Failed to add staff." });
    }
  };

  const handleDeleteStaff = async (id: string, email: string) => {
    if (!window.confirm(`Remove staff account "${email}"?`)) return;
    const res = await deleteStaffUser(id);
    if (!res.success) {
      setMessage({ type: "error", text: res.error || "Delete failed." });
    }
  };

  const handleToggleStaff = async (staff: StaffUser) => {
    const res = await toggleStaffStatus(staff.id, staff.is_active);
    if (!res.success) {
      setMessage({ type: "error", text: res.error || "Failed to toggle staff." });
    } else {
      setMessage({
        type: "success",
        text: `${staff.email} is now ${!staff.is_active ? "Active" : "Disabled"}.`,
      });
    }
  };

  const lastEmailAudit = auditLogs.find((l) => l.action.startsWith("alerts."));

  const handleSendTestEmail = async () => {
    setSendingTestEmail(true);
    setMessage(null);
    const res = await sendTestAlertEmail();
    setSendingTestEmail(false);
    setMessage(
      res.success
        ? { type: "success", text: "Test alert email sent! Check your inbox." }
        : { type: "error", text: res.error || "Failed to send test email." }
    );
  };

  const handleSaveEmailConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEmail(true);
    setMessage(null);
    const res = await saveTenantSmtpConfig(smtpEmail, smtpPass);
    setSavingEmail(false);
    if (res.success) {
      setIsEmailModalOpen(false);
      setSmtpPass("");
      setMessage({
        type: "success",
        text: "Gmail SMTP configuration saved! Click 'Send Test Email' to verify.",
      });
    } else {
      setMessage({ type: "error", text: res.error || "Failed to save email." });
    }
  };

  const handleRemoveEmailConfig = async () => {
    setSavingEmail(true);
    const res = await clearTenantSmtpConfig();
    setSavingEmail(false);
    if (res.success) {
      setIsEmailModalOpen(false);
      setSmtpEmail("");
      setSmtpPass("");
      setMessage({ type: "success", text: "Custom email configuration removed." });
    }
  };

  const handleToggleAutoNotify = async () => {
    const next = !autoNotifyStudents;
    setAutoNotifyStudents(next);
    const res = await toggleStudentExpiryAlerts(next);
    if (!res.success) {
      setAutoNotifyStudents(!next);
      setMessage({ type: "error", text: res.error || "Failed to update." });
    } else {
      setMessage({
        type: "success",
        text: `Automated 3-day student expiry emails ${next ? "enabled" : "disabled"}.`,
      });
    }
  };

  const handleBackupNow = async () => {
    setBackingUp(true);
    setBackupUrl(null);
    setMessage(null);
    const res = await runManualCloudBackup();
    setBackingUp(false);
    if (res.success && res.downloadUrl) {
      setBackupUrl(res.downloadUrl);
      setMessage({
        type: "success",
        text: "Full JSON backup uploaded to Neon Object Storage.",
      });
    } else {
      setMessage({ type: "error", text: res.error || "Backup failed." });
    }
  };

  return (
    <div className="space-y-6">
      {message && (
        <div
          className={`p-4 rounded-xl text-sm flex items-center justify-between ${
            message.type === "success"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : "bg-rose-50 border border-rose-200 text-rose-800"
          }`}
        >
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4" />
            {message.text}
          </span>
          <button onClick={() => setMessage(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Custom Working Days & Holidays */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Working Days &amp; Custom Holidays
              </h3>
              <p className="text-xs text-slate-500">
                Used to calculate accurate attendance rates in Member Profiles &amp; Passes.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-2">
              Working Days
            </label>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => {
                const active = workingDays.includes(day.id);
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => toggleDay(day.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-2">
              Custom Holidays ({holidays.length})
            </label>
            <div className="flex gap-2">
              <input
                type="date"
                value={newHoliday}
                onChange={(e) => setNewHoliday(e.target.value)}
                className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
              />
              <button
                type="button"
                onClick={addHoliday}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            {holidays.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {holidays.map((date) => (
                  <span
                    key={date}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-mono"
                  >
                    {date}
                    <button
                      type="button"
                      onClick={() => removeHoliday(date)}
                      className="hover:text-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleSaveSchedule}
            disabled={savingSchedule}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {savingSchedule && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save Schedule</span>
          </button>
        </div>

        {/* 2. Staff / Sub-Admin Roles */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Scanner Staff Accounts
              </h3>
              <p className="text-xs text-slate-500">
                Staff can access QR Scanner &amp; Student Profiles only (no member edits/deletes).
              </p>
            </div>
          </div>

          <form onSubmit={handleAddStaff} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="email"
              required
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              placeholder="staff@org.com"
              className="px-3 py-2 border border-slate-200 rounded-xl text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              value={staffPassword}
              onChange={(e) => setStaffPassword(e.target.value)}
              placeholder="Password (6+ chars)"
              className="px-3 py-2 border border-slate-200 rounded-xl text-sm"
            />
            <button
              type="submit"
              disabled={creatingStaff}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {creatingStaff ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>Add Staff</span>
            </button>
          </form>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {staffUsers.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400">
                No scanner staff accounts created yet.
              </div>
            ) : (
              staffUsers.map((s) => (
                <div
                  key={s.id}
                  className="px-4 py-2.5 flex items-center justify-between text-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800">{s.email}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          s.is_active
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {s.is_active ? "Active" : "Disabled"}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Scanner Gatekeeper &bull; Added {formatDate(s.created_at)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleToggleStaff(s)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      {s.is_active ? "Disable" : "Enable"}
                    </button>
                    <button
                      onClick={() => handleDeleteStaff(s.id, s.email)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Remove staff"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 3. Cloud Backups & Audit Trail */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Cloud Backups &amp; Organization Audit Trail
              </h3>
              <p className="text-xs text-slate-500">
                Automated daily backups run via Vercel Cron to Neon Object Storage.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border ${
                mailerConfigured
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-slate-100 border-slate-200 text-slate-600"
              }`}
            >
              Email Alerts: {mailerConfigured ? "Configured" : "Not Configured"}
              {lastEmailAudit ? ` (Last: ${formatDate(lastEmailAudit.created_at)})` : ""}
            </span>

            <button
              type="button"
              onClick={() => setIsEmailModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5 text-indigo-600" />
              <span>Configure Email</span>
            </button>

            {mailerConfigured && (
              <button
                type="button"
                onClick={handleSendTestEmail}
                disabled={sendingTestEmail}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {sendingTestEmail ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Mail className="w-3.5 h-3.5" />
                )}
                <span>Send Test Email</span>
              </button>
            )}

            {backupUrl && (
              <a
                href={backupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold"
              >
                <span>Download Backup</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={handleBackupNow}
              disabled={backingUp}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              {backingUp ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CloudUpload className="w-4 h-4" />
              )}
              <span>{backingUp ? "Backing up..." : "Backup Now"}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-semibold text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Time</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Target</th>
                <th className="px-4 py-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                    No audit events recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">
                      {formatDate(log.created_at)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap font-medium">
                      {log.actor_email}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-[11px] text-indigo-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap font-medium">
                      {log.target || "—"}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500 max-w-sm truncate">
                      {log.details || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Configure Email SMTP Modal */}
      {isEmailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Configure Email Alerts (Gmail SMTP)
                  </h3>
                  <p className="text-xs text-slate-500">
                    100% free using a Google App Password.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsEmailModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEmailConfig} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Gmail Address
                </label>
                <input
                  type="email"
                  required
                  value={smtpEmail}
                  onChange={(e) => setSmtpEmail(e.target.value)}
                  placeholder="your-email@gmail.com"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold uppercase text-slate-600">
                    Google App Password
                  </label>
                  <a
                    href="https://myaccount.google.com/apppasswords"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1"
                  >
                    <span>Get App Password</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <input
                  type="password"
                  required
                  value={smtpPass}
                  onChange={(e) => setSmtpPass(e.target.value)}
                  placeholder="16-character App Password"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900"
                />
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    Auto-Email Students 3 Days Before Expiry
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Daily cron emails students with an email address 3 days before expiry.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={autoNotifyStudents}
                  onChange={handleToggleAutoNotify}
                  className="w-4 h-4 accent-indigo-600 rounded"
                />
              </label>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                {tenant.smtp_email ? (
                  <button
                    type="button"
                    onClick={handleRemoveEmailConfig}
                    disabled={savingEmail}
                    className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                  >
                    Remove
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEmailModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEmail}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {savingEmail && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Save Email</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
