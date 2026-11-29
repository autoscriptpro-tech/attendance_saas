"use client";

import { useState, useEffect } from "react";
import { Member } from "@/types/database.types";
import { getMemberProfileSummary, ProfileAnalytics } from "@/app/dashboard/profile/actions";
import MemberProfileCard from "@/components/MemberProfileCard";
import QrScanner from "@/components/QrScanner";
import {
  Search,
  Camera,
  CameraOff,
  User,
  Users,
  Loader2,
  AlertCircle,
  Sparkles,
} from "lucide-react";

interface ProfileLookupClientProps {
  tenantName: string;
  initialMembers: Member[];
  initialSelectedId?: string;
}

export default function ProfileLookupClient({
  tenantName,
  initialMembers,
  initialSelectedId,
}: ProfileLookupClientProps) {
  const [searchTerm, setSearchTerm] = useState(initialSelectedId || "");
  const [loading, setLoading] = useState(false);
  const [analytics, setAnalytics] = useState<ProfileAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const fetchProfile = async (idOrRegNo: string) => {
    if (!idOrRegNo.trim()) return;
    setLoading(true);
    setError(null);
    setIsCameraActive(false);

    const res = await getMemberProfileSummary(idOrRegNo.trim());
    setLoading(false);

    if (res.success && res.data) {
      setAnalytics(res.data);
      setSearchTerm(res.data.member.reg_no);
    } else {
      setError(res.error || "Student not found.");
      setAnalytics(null);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProfile(searchTerm);
  };

  // If initial ID provided (e.g. from query param)
  useEffect(() => {
    if (initialSelectedId) {
      fetchProfile(initialSelectedId);
    }
  }, [initialSelectedId]);

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      {/* Title Header */}
      <div className="text-center sm:text-left">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Student Profile &amp; Attendance Analytics
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Search student ID or scan QR code to inspect complete attendance records.
        </p>
      </div>

      {/* Search Bar matching screenshot */}
      <div className="bg-slate-900 p-5 rounded-3xl border border-slate-800 shadow-xl space-y-3">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
          Enter ID or Scan
        </label>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="e.g. ENR-102, S10011..."
              className="w-full px-4 py-3 bg-slate-800/90 border border-slate-700 rounded-2xl text-white font-mono text-sm uppercase placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:bg-slate-800 transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={!searchTerm.trim() || loading}
            className="px-5 py-3 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-bold rounded-2xl text-xs sm:text-sm shadow-md shadow-cyan-600/30 transition-all cursor-pointer flex items-center gap-1.5"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCameraActive(!isCameraActive)}
            className={`p-3 rounded-2xl border transition-all cursor-pointer ${
              isCameraActive
                ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                : "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-600/30"
            }`}
            title={isCameraActive ? "Close Camera" : "Scan Member QR Code"}
          >
            {isCameraActive ? <CameraOff className="w-5 h-5" /> : <Camera className="w-5 h-5" />}
          </button>
        </form>

        {/* Live Camera Scanner Drawer */}
        {isCameraActive && (
          <div className="pt-2 animate-in fade-in slide-in-from-top-3 duration-200">
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
              <p className="text-[11px] text-cyan-300 font-semibold mb-2 text-center flex items-center justify-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Point camera at Student QR Code to auto-load profile</span>
              </p>
              <QrScanner
                onScan={(code) => {
                  fetchProfile(code);
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs sm:text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Spinner */}
      {loading && (
        <div className="p-12 bg-white rounded-3xl border border-slate-200 shadow-xs text-center flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-3" />
          <p className="text-sm font-bold text-slate-800">Retrieving Student Analytics...</p>
          <p className="text-xs text-slate-500 mt-1">
            Calculating possible days, present days, leaves &amp; attendance percentage
          </p>
        </div>
      )}

      {/* Profile Card Output */}
      {analytics && !loading && (
        <div className="pt-2">
          <MemberProfileCard analytics={analytics} tenantName={tenantName} />
        </div>
      )}

      {/* Quick Select from Member Roster if no search yet */}
      {!analytics && !loading && initialMembers.length > 0 && (
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Users className="w-4 h-4 text-indigo-600" />
            <span>Or Click a Student from Roster</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {initialMembers.slice(0, 8).map((m) => (
              <button
                key={m.id}
                onClick={() => fetchProfile(m.reg_no)}
                className="p-3 rounded-2xl border border-slate-200/80 hover:border-indigo-500/50 hover:bg-indigo-50/40 text-left transition-all cursor-pointer flex items-center justify-between group"
              >
                <div>
                  <h5 className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                    {m.full_name}
                  </h5>
                  <span className="font-mono text-[11px] font-bold text-indigo-900 bg-slate-100 px-1.5 py-0.5 rounded mt-0.5 inline-block">
                    {m.reg_no}
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-slate-400 group-hover:text-indigo-600">
                  View Profile &rarr;
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
