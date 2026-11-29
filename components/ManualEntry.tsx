"use client";

import { useState } from "react";
import { Keyboard, ArrowRight, Loader2 } from "lucide-react";

interface ManualEntryProps {
  onScan: (regNo: string) => Promise<void>;
  loading: boolean;
}

export default function ManualEntry({ onScan, loading }: ManualEntryProps) {
  const [regNo, setRegNo] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regNo.trim() || loading) return;

    const value = regNo.trim();
    setRegNo("");
    await onScan(value);
  };

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
      <div className="flex items-center gap-2 mb-3">
        <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
          <Keyboard className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-800">Manual Registration Number Fallback</h3>
          <p className="text-xs text-slate-500">
            Type Registration Number directly if camera is unavailable or in low lighting.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <input
            type="text"
            value={regNo}
            onChange={(e) => setRegNo(e.target.value)}
            disabled={loading}
            placeholder="Type Reg No (e.g. S10011) & press Enter..."
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 font-mono text-sm uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all disabled:opacity-50"
          />
        </div>

        <button
          type="submit"
          disabled={!regNo.trim() || loading}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>Log Attendance</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
