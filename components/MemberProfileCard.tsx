"use client";

import { useState } from "react";
import { ProfileAnalytics } from "@/app/dashboard/profile/actions";
import { formatDateOnly, formatDate } from "@/lib/utils";
import QrCodeModal from "@/components/QrCodeModal";
import {
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Phone,
  QrCode,
  CheckCheck,
  TrendingUp,
  User,
  History,
  XCircle,
} from "lucide-react";

interface MemberProfileCardProps {
  analytics: ProfileAnalytics;
  tenantName: string;
  onClose?: () => void;
}

export default function MemberProfileCard({
  analytics,
  tenantName,
  onClose,
}: MemberProfileCardProps) {
  const [showQrModal, setShowQrModal] = useState(false);
  const { member, totalPossibleDays, daysPresent, sundaysAndHolidays, totalLeave, attendanceRate, recentLogs } =
    analytics;

  const initials = member.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isGoodRate = attendanceRate >= 75;
  const isAverageRate = attendanceRate >= 50 && attendanceRate < 75;

  return (
    <div className="w-full max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl text-white overflow-hidden animate-in fade-in zoom-in-95 duration-200">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-cyan-600 via-indigo-600 to-indigo-700 px-6 py-4 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-200">
            Student / Member Profile
          </span>
          <h3 className="font-extrabold text-base text-white">{tenantName}</h3>
        </div>

        <button
          onClick={() => setShowQrModal(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-xs font-semibold text-white border border-white/20 transition-all cursor-pointer"
        >
          <QrCode className="w-3.5 h-3.5 text-cyan-200" />
          <span>QR Pass</span>
        </button>
      </div>

      <div className="p-6 space-y-6">
        {/* Avatar Box (matching screenshot aesthetic) */}
        <div className="flex flex-col items-center text-center">
          <div className="w-28 h-36 rounded-2xl bg-slate-800/90 border-2 border-cyan-400/80 shadow-lg shadow-cyan-500/10 flex flex-col items-center justify-center relative overflow-hidden mb-3">
            <div className="w-14 h-14 rounded-full bg-slate-700/80 flex items-center justify-center text-slate-300 font-bold text-lg mb-1">
              {initials}
            </div>
            <User className="w-16 h-16 text-slate-600/50 absolute -bottom-3" />
          </div>

          <h2 className="text-xl font-bold tracking-tight text-white uppercase">
            {member.full_name}
          </h2>
          <div className="mt-0.5 inline-block px-3 py-0.5 rounded-lg bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-mono text-sm font-bold tracking-wider">
            {member.reg_no}
          </div>
        </div>

        {/* Member Meta Info */}
        <div className="space-y-1.5 text-xs text-slate-300 border-b border-slate-800 pb-4">
          {member.phone && (
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Phone:</span>
              <span className="font-medium text-slate-200">{member.phone}</span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-slate-400">Join Date:</span>
            <span className="font-medium text-slate-200">{formatDateOnly(member.created_at)}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400">Membership Validity:</span>
            <span className="font-medium text-slate-200">
              {member.membership_valid_until
                ? formatDateOnly(member.membership_valid_until)
                : "Lifetime"}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400">Status:</span>
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                member.is_active ? "text-emerald-400" : "text-amber-400"
              }`}
            >
              {member.is_active ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Active</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Inactive</span>
                </>
              )}
            </span>
          </div>
        </div>

        {/* Attendance Statistics Grid (matching screenshot) */}
        <div className="space-y-3">
          <h4 className="text-xs uppercase tracking-wider font-bold text-slate-400">
            Attendance Statistics
          </h4>

          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between py-1 border-b border-slate-800/60">
              <span className="text-slate-300 text-xs sm:text-sm">Total Possible Days:</span>
              <span className="font-bold text-white">{totalPossibleDays}</span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-slate-800/60">
              <span className="text-slate-300 text-xs sm:text-sm">Days Present:</span>
              <span className="font-bold text-cyan-400 text-base">{daysPresent}</span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-slate-800/60">
              <span className="text-slate-300 text-xs sm:text-sm">Holidays &amp; Sundays:</span>
              <span className="font-bold text-slate-400">{sundaysAndHolidays}</span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-slate-800/60">
              <span className="text-slate-300 text-xs sm:text-sm">Total Leave (Absent):</span>
              <span className="font-bold text-rose-400 text-base">{totalLeave}</span>
            </div>
          </div>
        </div>

        {/* Attendance Rate Progress Banner */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>Attendance Rate:</span>
            </span>
            <span
              className={`text-lg font-extrabold ${
                isGoodRate ? "text-emerald-400" : isAverageRate ? "text-amber-400" : "text-rose-400"
              }`}
            >
              {attendanceRate}%
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isGoodRate
                  ? "bg-gradient-to-r from-emerald-500 to-emerald-400"
                  : isAverageRate
                  ? "bg-gradient-to-r from-amber-500 to-amber-400"
                  : "bg-gradient-to-r from-rose-500 to-rose-400"
              }`}
              style={{ width: `${attendanceRate}%` }}
            />
          </div>
        </div>

        {/* Recent Attendance Scans Timeline */}
        <div className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-cyan-400" />
              <span>Recent Check-In Records</span>
            </span>
            <span className="font-mono text-[11px]">{recentLogs.length} logs</span>
          </div>

          <div className="max-h-48 overflow-y-auto divide-y divide-slate-800/70 rounded-2xl bg-slate-950/70 border border-slate-800 p-2 text-xs">
            {recentLogs.length === 0 ? (
              <p className="p-4 text-center text-slate-500">No attendance scans recorded yet.</p>
            ) : (
              recentLogs.slice(0, 10).map((log) => {
                const isSuccess = log.scan_status === "success";
                return (
                  <div key={log.id} className="py-2 px-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {isSuccess ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-amber-400" />
                      )}
                      <span className="text-slate-300">{formatDate(log.scanned_at)}</span>
                    </div>
                    <span
                      className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                        isSuccess
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                      }`}
                    >
                      {log.scan_status}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* QR Pass Modal */}
      {showQrModal && (
        <QrCodeModal
          member={member}
          tenantName={tenantName}
          onClose={() => setShowQrModal(false)}
        />
      )}
    </div>
  );
}
