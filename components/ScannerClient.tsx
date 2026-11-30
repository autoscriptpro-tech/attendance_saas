"use client";

import { useState } from "react";
import QrScanner from "@/components/QrScanner";
import ManualEntry from "@/components/ManualEntry";
import ScanResultBanner from "@/components/ScanResultBanner";
import { recordAttendance, AttendanceResult } from "@/app/dashboard/scanner/actions";
import { AttendanceLog } from "@/types/database.types";
import { formatDate } from "@/lib/utils";
import {
  History,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Keyboard,
  Camera,
  CheckCheck,
  Shield,
  Loader2,
} from "lucide-react";

interface ScannerClientProps {
  initialLogs: AttendanceLog[];
  tenantName: string;
  enableCheckout?: boolean;
}

export default function ScannerClient({
  initialLogs,
  tenantName,
  enableCheckout = false,
}: ScannerClientProps) {
  const [logs, setLogs] = useState<AttendanceLog[]>(initialLogs);
  const [currentResult, setCurrentResult] = useState<AttendanceResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [showManual, setShowManual] = useState(false);

  const handleProcessScan = async (regNo: string) => {
    if (processing) return;
    setProcessing(true);

    try {
      const result = await recordAttendance(regNo);
      setCurrentResult(result);

      if (result.member && result.scannedAt) {
        // Prepend to recent logs
        const newLogEntry: AttendanceLog = {
          id: `temp-${Date.now()}`,
          tenant_id: result.member.tenant_id,
          member_id: result.member.id,
          scanned_at: result.scannedAt,
          scan_status:
            result.status === "not_found" || result.status === "error"
              ? "inactive"
              : result.status,
          scan_type: result.scanType || "in",
          members: {
            full_name: result.member.full_name,
            reg_no: result.member.reg_no,
            phone: result.member.phone,
          },
        };

        setLogs((prev) => [newLogEntry, ...prev]);
      }
    } catch (err: unknown) {
      console.error("Attendance processing failed:", err);
      setCurrentResult({
        success: false,
        status: "error",
        message: "Connection failed. Please retry scan.",
      });
    } finally {
      setProcessing(false);
    }
  };

  const successScansToday = logs.filter((l) => l.scan_status === "success").length;

  // Compute live "Currently Inside" members when Check-In/Check-Out is enabled
  const currentlyInside = (() => {
    if (!enableCheckout) return [];
    const latestByMember = new Map<string, AttendanceLog>();
    for (const log of logs) {
      if (log.scan_status !== "success") continue;
      if (!latestByMember.has(log.member_id)) {
        latestByMember.set(log.member_id, log);
      }
    }
    return Array.from(latestByMember.values()).filter(
      (l) => l.scan_type === "in"
    );
  })();

  return (
    <div className="space-y-4 max-w-xl mx-auto pb-10">
      {/* Top Mobile Bar */}
      <div className="flex items-center justify-between bg-white px-4 py-3 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900 leading-tight">
            Attendance Station
            {enableCheckout && (
              <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                In / Out
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500 font-medium">{tenantName}</p>
        </div>

        <div className="flex items-center gap-2">
          {processing ? (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Verifying...</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>{successScansToday} Verified Today</span>
            </div>
          )}
        </div>
      </div>

      {/* Immediate Visual Result Alert Banner */}
      {currentResult && (
        <ScanResultBanner
          result={currentResult}
          onDismiss={() => setCurrentResult(null)}
        />
      )}

      {/* Modern High-End Viewfinder */}
      <QrScanner onScan={handleProcessScan} disabled={processing} />

      {/* Manual Input Toggle / Quick Input */}
      <div className="space-y-3">
        <button
          onClick={() => setShowManual(!showManual)}
          className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold text-slate-700 flex items-center justify-between shadow-xs transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-indigo-600" />
            <span>Need to type manually? (Camera fallback)</span>
          </span>
          <span className="text-[11px] text-indigo-600 font-bold uppercase tracking-wider">
            {showManual ? "Hide Keypad" : "Show Keypad"}
          </span>
        </button>

        {showManual && (
          <div className="animate-in fade-in slide-in-from-top-2 duration-150">
            <ManualEntry onScan={handleProcessScan} loading={processing} />
          </div>
        )}
      </div>

      {/* Currently Inside Live Board (only when Check-In/Out is enabled) */}
      {enableCheckout && (
        <div className="bg-white rounded-2xl border border-indigo-200/80 shadow-xs overflow-hidden">
          <div className="px-4 py-3 bg-indigo-50/70 border-b border-indigo-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-indigo-950 uppercase tracking-wider">
                Currently Inside ({currentlyInside.length})
              </span>
            </div>
            <span className="text-[11px] text-indigo-600 font-medium">
              Live Presence Board
            </span>
          </div>
          {currentlyInside.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-400">
              No members currently checked in.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-52 overflow-y-auto">
              {currentlyInside.map((entry) => (
                <div
                  key={entry.id}
                  className="px-4 py-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-900">
                      {entry.members?.full_name || "Member"}
                    </span>
                    <span className="ml-2 font-mono text-[11px] text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                      {entry.members?.reg_no}
                    </span>
                  </div>
                  <span className="text-slate-500">
                    In at {formatDate(entry.scanned_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Live Recent Scans Feed */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">
              Live Scan Activity
            </h3>
          </div>
          <span className="text-[11px] text-slate-500 font-mono">
            {logs.length} logged
          </span>
        </div>

        <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
          {logs.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-xs">
              Waiting for scans... Point the camera at any member&apos;s QR badge.
            </div>
          ) : (
            logs.map((log) => {
              const isSuccess = log.scan_status === "success";
              const isWarning =
                log.scan_status === "inactive" || log.scan_status === "expired_member";

              return (
                <div
                  key={log.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        isSuccess
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                          : isWarning
                          ? "bg-amber-50 text-amber-600 border border-amber-200"
                          : "bg-rose-50 text-rose-600 border border-rose-200"
                      }`}
                    >
                      {isSuccess && <CheckCircle2 className="w-4 h-4" />}
                      {isWarning && <AlertTriangle className="w-4 h-4" />}
                      {!isSuccess && !isWarning && <XCircle className="w-4 h-4" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 text-xs truncate">
                          {log.members?.full_name || "Unknown Member"}
                        </span>
                        <span className="font-mono text-[11px] px-1.5 py-0.2 rounded bg-slate-100 text-indigo-900 border border-slate-200 font-bold flex-shrink-0">
                          {log.members?.reg_no || "N/A"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                        <Clock className="w-3 h-3 flex-shrink-0" />
                        <span>{formatDate(log.scanned_at)}</span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase flex-shrink-0 ${
                      isSuccess
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        : isWarning
                        ? "bg-amber-100 text-amber-900 border border-amber-200"
                        : "bg-rose-100 text-rose-800 border border-rose-200"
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
  );
}
