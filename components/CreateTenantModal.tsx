"use client";

import { useState } from "react";
import {
  Plus,
  X,
  Building2,
  Mail,
  Lock,
  Calendar,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { createTenant } from "@/app/super-admin/actions";

export default function CreateTenantModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [licenseMode, setLicenseMode] = useState<"days" | "date">("days");
  const [days, setDays] = useState(30);
  const [enableCheckout, setEnableCheckout] = useState(false);
  const [customDate, setCustomDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split("T")[0];
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    if (licenseMode === "days") {
      formData.delete("valid_until");
      formData.set("days", String(days));
    } else {
      formData.delete("days");
      formData.set("valid_until", customDate);
    }
    formData.set("enable_checkout", String(enableCheckout));

    const result = await createTenant(formData);

    setLoading(false);

    if (!result.success) {
      setError(result.error || "Failed to create tenant.");
    } else {
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setIsOpen(false);
      }, 1000);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Create New Tenant</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-600/10 text-indigo-400 border border-indigo-500/20">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Create Organization Tenant</h3>
                  <p className="text-xs text-slate-400">
                    Provisions a new Admin User &amp; Tenant Record in Neon DB
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="mt-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Tenant organization successfully created!</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Tenant / Organization Name
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500 pointer-events-none" />
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="e.g. Acme Fitness & Gym"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Admin Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500 pointer-events-none" />
                  <input
                    type="email"
                    name="email"
                    required
                    placeholder="admin@acmefitness.com"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Initial Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500 pointer-events-none" />
                  <input
                    type="password"
                    name="password"
                    required
                    minLength={6}
                    placeholder="Temporary login password (min 6 chars)"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* License Mode Switcher */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    License Validity
                  </label>
                  <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700 text-xs">
                    <button
                      type="button"
                      onClick={() => setLicenseMode("days")}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                        licenseMode === "days"
                          ? "bg-indigo-600 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Duration (Days)
                    </button>
                    <button
                      type="button"
                      onClick={() => setLicenseMode("date")}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                        licenseMode === "date"
                          ? "bg-indigo-600 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Custom Date
                    </button>
                  </div>
                </div>

                {licenseMode === "days" ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {[7, 30, 90, 180, 365].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setDays(preset)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                            days === preset
                              ? "bg-indigo-600/20 border-indigo-500 text-indigo-300"
                              : "bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white"
                          }`}
                        >
                          {preset === 365 ? "1 Year" : `${preset} Days`}
                        </button>
                      ))}
                    </div>
                    <div className="relative">
                      <Calendar className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500 pointer-events-none" />
                      <input
                        type="number"
                        name="days"
                        value={days}
                        onChange={(e) => setDays(Math.max(1, parseInt(e.target.value || "1", 10)))}
                        min={1}
                        max={3650}
                        className="w-full pl-10 pr-3.5 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    <Calendar className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500 pointer-events-none" />
                    <input
                      type="date"
                      name="valid_until"
                      value={customDate}
                      onChange={(e) => setCustomDate(e.target.value)}
                      required
                      className="w-full pl-10 pr-3.5 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 [color-scheme:dark]"
                    />
                  </div>
                )}
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-800/60 border border-slate-700 cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-slate-200">
                    Enable Check-In / Check-Out Mode
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Default is In-Time only. Turn on to track Out-Time on second scan.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={enableCheckout}
                  onChange={(e) => setEnableCheckout(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600 rounded"
                />
              </label>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-sm font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold transition-all inline-flex items-center gap-2 cursor-pointer shadow-md shadow-indigo-600/30"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{loading ? "Provisioning..." : "Create Tenant"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
