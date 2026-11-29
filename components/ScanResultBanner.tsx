"use client";

import { useEffect } from "react";
import { AttendanceResult } from "@/app/dashboard/scanner/actions";
import { formatDate } from "@/lib/utils";
import { CheckCircle2, AlertTriangle, XCircle, Clock, ShieldAlert } from "lucide-react";

interface ScanResultBannerProps {
  result: AttendanceResult | null;
  onDismiss?: () => void;
}

export default function ScanResultBanner({ result, onDismiss }: ScanResultBannerProps) {
  useEffect(() => {
    if (!result) return;

    // Web Audio API feedback
    try {
      const AudioContext = window.AudioContext || (window as unknown as { webkitAudioContext: typeof window.AudioContext }).webkitAudioContext;
      if (AudioContext) {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        if (result.status === "success") {
          // Cheerful chime: 880Hz rising to 1320Hz
          osc.type = "sine";
          osc.frequency.setValueAtTime(880, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.15);
          gain.gain.setValueAtTime(0.3, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
          osc.start();
          osc.stop(ctx.currentTime + 0.3);
        } else {
          // Warning/Error buzz: 320Hz low tone
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(320, ctx.currentTime);
          gain.gain.setValueAtTime(0.2, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
          osc.start();
          osc.stop(ctx.currentTime + 0.35);
        }
      }
    } catch {
      // Audio autoplay policy or browser restriction
    }
  }, [result]);

  if (!result) return null;

  const isSuccess = result.status === "success";
  const isWarning = result.status === "inactive" || result.status === "expired_member";

  return (
    <div
      className={`p-5 rounded-2xl border shadow-lg transition-all animate-in fade-in slide-in-from-top-3 duration-200 ${
        isSuccess
          ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-900"
          : isWarning
          ? "bg-amber-500/15 border-amber-500/40 text-amber-950"
          : "bg-rose-500/15 border-rose-500/40 text-rose-950"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          {/* Icon */}
          <div
            className={`p-2.5 rounded-xl flex-shrink-0 ${
              isSuccess
                ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/30"
                : isWarning
                ? "bg-amber-500 text-white shadow-md shadow-amber-500/30"
                : "bg-rose-600 text-white shadow-md shadow-rose-600/30"
            }`}
          >
            {isSuccess && <CheckCircle2 className="w-6 h-6" />}
            {isWarning && <AlertTriangle className="w-6 h-6" />}
            {!isSuccess && !isWarning && <XCircle className="w-6 h-6" />}
          </div>

          {/* Text details */}
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-base tracking-tight">
                {isSuccess
                  ? "Attendance Logged Successfully"
                  : isWarning
                  ? result.status === "inactive"
                    ? "Notice: Member Inactive"
                    : "Notice: Membership Expired"
                  : "Attendance Verification Failed"}
              </h4>

              <span
                className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                  isSuccess
                    ? "bg-emerald-100 border-emerald-300 text-emerald-800"
                    : isWarning
                    ? "bg-amber-100 border-amber-300 text-amber-900"
                    : "bg-rose-100 border-rose-300 text-rose-900"
                }`}
              >
                {result.status}
              </span>
            </div>

            <p className="mt-1 text-sm font-medium opacity-90">{result.message}</p>

            {result.member && (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs opacity-80 pt-2 border-t border-current/15">
                <div>
                  <span className="font-semibold">Reg No: </span>
                  <span className="font-mono">{result.member.reg_no}</span>
                </div>
                <div>
                  <span className="font-semibold">Name: </span>
                  <span>{result.member.full_name}</span>
                </div>
                {result.scannedAt && (
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{formatDate(result.scannedAt)}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-xs font-semibold underline opacity-60 hover:opacity-100 transition-opacity flex-shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
