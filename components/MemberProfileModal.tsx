"use client";

import { useEffect, useState } from "react";
import { Member } from "@/types/database.types";
import { getMemberProfileSummary, ProfileAnalytics } from "@/app/dashboard/profile/actions";
import MemberProfileCard from "@/components/MemberProfileCard";
import { X, Loader2, AlertCircle } from "lucide-react";

interface MemberProfileModalProps {
  member: Member;
  tenantName: string;
  onClose: () => void;
}

export default function MemberProfileModal({
  member,
  tenantName,
  onClose,
}: MemberProfileModalProps) {
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<ProfileAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStats() {
      setLoading(true);
      setError(null);
      const res = await getMemberProfileSummary(member.id);
      setLoading(false);
      if (res.success && res.data) {
        setAnalytics(res.data);
      } else {
        setError(res.error || "Failed to load member profile data.");
      }
    }
    fetchStats();
  }, [member.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150 overflow-y-auto">
      <div className="relative w-full max-w-md my-8">
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 z-50 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 shadow-xl transition-all cursor-pointer"
          title="Close Profile"
        >
          <X className="w-4 h-4" />
        </button>

        {loading ? (
          <div className="p-12 bg-slate-900 border border-slate-800 rounded-3xl text-center shadow-2xl flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 text-cyan-400 animate-spin mb-3" />
            <p className="text-sm font-semibold text-slate-200">Loading Student Profile...</p>
            <p className="text-xs text-slate-500 mt-1">Calculating attendance metrics &amp; logs</p>
          </div>
        ) : error || !analytics ? (
          <div className="p-8 bg-slate-900 border border-slate-800 rounded-3xl text-center shadow-2xl">
            <AlertCircle className="w-8 h-8 text-rose-400 mx-auto mb-2" />
            <h4 className="font-bold text-white text-sm">Failed to Load Profile</h4>
            <p className="text-xs text-slate-400 mt-1 mb-4">{error}</p>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold"
            >
              Close
            </button>
          </div>
        ) : (
          <MemberProfileCard
            analytics={analytics}
            tenantName={tenantName}
            onClose={onClose}
          />
        )}
      </div>
    </div>
  );
}
