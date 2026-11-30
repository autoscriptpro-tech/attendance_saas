"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AttendanceLog } from "@/types/database.types";
import { formatDate } from "@/lib/utils";
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Calendar,
  Filter,
  Download,
  CloudUpload,
  Loader2,
  ExternalLink,
} from "lucide-react";

interface LogsClientProps {
  logs: AttendanceLog[];
  memberOptions?: { id: string; reg_no: string; full_name: string }[];
  initialFrom?: string;
  initialTo?: string;
  initialMember?: string;
}

export default function LogsClient({
  logs,
  memberOptions = [],
  initialFrom = "",
  initialTo = "",
  initialMember = "",
}: LogsClientProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [fromDate, setFromDate] = useState(initialFrom);
  const [toDate, setToDate] = useState(initialTo);
  const [selectedMember, setSelectedMember] = useState(initialMember);
  const [archiving, setArchiving] = useState(false);

  const applyServerFilters = (nextFrom: string, nextTo: string, nextMember: string) => {
    const params = new URLSearchParams();
    if (nextFrom) params.set("from", nextFrom);
    if (nextTo) params.set("to", nextTo);
    if (nextMember) params.set("member", nextMember);
    const qs = params.toString();
    router.push(qs ? `/dashboard/logs?${qs}` : "/dashboard/logs");
  };
  const [archiveInfo, setArchiveInfo] = useState<{
    url?: string;
    error?: string;
  } | null>(null);

  const filteredLogs = logs.filter((log) => {
    const term = searchTerm.toLowerCase();
    const nameMatch = log.members?.full_name?.toLowerCase().includes(term);
    const regMatch = log.members?.reg_no?.toLowerCase().includes(term);
    const matchesSearch = nameMatch || regMatch;

    if (!matchesSearch) return false;
    if (statusFilter !== "all" && log.scan_status !== statusFilter) return false;
    return true;
  });

  const escapeCsvCell = (value: string) => {
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const buildCsvString = () => {
    const headers = ["Scan Time", "Registration No", "Full Name", "Phone", "Type", "Status", "Scanned By"];
    const rows = filteredLogs.map((log) => [
      escapeCsvCell(log.scanned_at),
      escapeCsvCell(log.members?.reg_no || ""),
      escapeCsvCell(log.members?.full_name || ""),
      escapeCsvCell(log.members?.phone || ""),
      escapeCsvCell((log.scan_type || "in").toUpperCase()),
      escapeCsvCell(log.scan_status),
      escapeCsvCell(log.scanned_by_email || ""),
    ]);

    return [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((e) => e.join(",")),
    ].join("\n");
  };

  const exportCSV = () => {
    if (filteredLogs.length === 0) return;
    const csvContent = buildCsvString();
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `attendance_logs_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const archiveToCloud = async () => {
    if (filteredLogs.length === 0 || archiving) return;
    setArchiving(true);
    setArchiveInfo(null);
    try {
      const res = await fetch("/api/storage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: `attendance_logs_${new Date().toISOString().split("T")[0]}.csv`,
          content: buildCsvString(),
          contentType: "text/csv",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setArchiveInfo({ error: data?.error || "Cloud archive failed." });
      } else {
        setArchiveInfo({ url: data.downloadUrl });
      }
    } catch {
      setArchiveInfo({ error: "Network error while archiving to cloud." });
    } finally {
      setArchiving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Attendance History &amp; Logs
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Complete verification audit log with timestamps and status records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={archiveToCloud}
            disabled={filteredLogs.length === 0 || archiving}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl text-sm font-semibold transition-all cursor-pointer shadow-xs"
          >
            {archiving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CloudUpload className="w-4 h-4" />
            )}
            <span>{archiving ? "Saving..." : "Save to Cloud"}</span>
          </button>

          <button
            onClick={exportCSV}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white rounded-xl text-sm font-semibold transition-all cursor-pointer shadow-xs"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {archiveInfo && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center justify-between ${
            archiveInfo.url
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : "bg-rose-50 border border-rose-200 text-rose-800"
          }`}
        >
          {archiveInfo.url ? (
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Snapshot archived to Neon Object Storage!
              <a
                href={archiveInfo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline font-semibold text-indigo-700"
              >
                Download Snapshot <ExternalLink className="w-3 h-3" />
              </a>
            </span>
          ) : (
            <span>{archiveInfo.error}</span>
          )}
          <button
            onClick={() => setArchiveInfo(null)}
            className="underline font-semibold ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Date Range & Member Server Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
            From Date
          </label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              applyServerFilters(e.target.value, toDate, selectedMember);
            }}
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
            To Date
          </label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              applyServerFilters(fromDate, e.target.value, selectedMember);
            }}
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
            Member
          </label>
          <select
            value={selectedMember}
            onChange={(e) => {
              setSelectedMember(e.target.value);
              applyServerFilters(fromDate, toDate, e.target.value);
            }}
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 bg-white"
          >
            <option value="">All Members</option>
            {memberOptions.map((m) => (
              <option key={m.id} value={m.id}>
                {m.full_name} ({m.reg_no})
              </option>
            ))}
          </select>
        </div>
        <div>
          <button
            type="button"
            onClick={() => {
              setFromDate("");
              setToDate("");
              setSelectedMember("");
              applyServerFilters("", "", "");
            }}
            className="w-full py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name or registration number..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 hidden sm:block" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs cursor-pointer"
          >
            <option value="all">All Statuses ({logs.length})</option>
            <option value="success">Success Only</option>
            <option value="expired_member">Expired Membership</option>
            <option value="inactive">Inactive Member</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500 tracking-wider">
              <tr>
                <th className="px-6 py-3.5">Scanned Timestamp</th>
                <th className="px-6 py-3.5">Registration No</th>
                <th className="px-6 py-3.5">Member Name</th>
                <th className="px-6 py-3.5">Phone</th>
                <th className="px-6 py-3.5">Scanned By</th>
                <th className="px-6 py-3.5">Verification Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 text-sm">
                    No attendance records found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const isSuccess = log.scan_status === "success";
                  const isWarning =
                    log.scan_status === "inactive" || log.scan_status === "expired_member";

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatDate(log.scanned_at)}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-xs bg-slate-100 text-indigo-900 border border-slate-200 px-2.5 py-1 rounded-lg">
                          {log.members?.reg_no || "N/A"}
                        </span>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-semibold text-slate-900">
                          {log.members?.full_name || "Unknown Member"}
                        </span>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-slate-500 text-xs">
                        {log.members?.phone || "N/A"}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-slate-500 text-xs">
                        {log.scanned_by_email || "—"}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {isSuccess && (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                                log.scan_type === "out"
                                  ? "bg-blue-50 text-blue-700 border border-blue-200"
                                  : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                              }`}
                            >
                              {log.scan_type === "out" ? "OUT" : "IN"}
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase ${
                              isSuccess
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : isWarning
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                          >
                            {isSuccess && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                            {isWarning && <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
                            {!isSuccess && !isWarning && <XCircle className="w-3.5 h-3.5 text-rose-600" />}
                            <span>{log.scan_status}</span>
                          </span>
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
    </div>
  );
}
