"use client";

import { useState } from "react";
import {
  Upload,
  X,
  FileSpreadsheet,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { bulkImportMembers, type CsvImportRow } from "@/app/dashboard/actions";

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export default function CsvImportModal({ isOpen, onClose }: CsvImportModalProps) {
  const [rows, setRows] = useState<CsvImportRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const downloadTemplate = () => {
    const csv = [
      "reg_no,full_name,email,phone,membership_valid_until,is_active",
      "S1001,Alice Johnson,alice@example.com,+919876543210,2027-03-31,true",
      "S1002,Bob Smith,bob@example.com,+919876543211,2027-03-31,true",
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "members_import_template.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setResultMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      setError("CSV must contain a header row and at least one member row.");
      setRows([]);
      return;
    }

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const regIdx = headers.findIndex((h) => h === "reg_no" || h === "regno" || h === "id");
    const nameIdx = headers.findIndex((h) => h === "full_name" || h === "name");
    const emailIdx = headers.findIndex((h) => h === "email" || h === "mail");
    const phoneIdx = headers.findIndex((h) => h === "phone" || h === "mobile");
    const validIdx = headers.findIndex(
      (h) => h === "membership_valid_until" || h === "valid_until" || h === "expiry"
    );
    const activeIdx = headers.findIndex((h) => h === "is_active" || h === "active");

    if (regIdx === -1 || nameIdx === -1) {
      setError('CSV header must include "reg_no" and "full_name" columns.');
      setRows([]);
      return;
    }

    const parsed: CsvImportRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const reg_no = cols[regIdx] || "";
      const full_name = cols[nameIdx] || "";
      if (!reg_no || !full_name) continue;

      const activeRaw = activeIdx !== -1 ? (cols[activeIdx] || "").toLowerCase() : "true";
      parsed.push({
        reg_no,
        full_name,
        email: emailIdx !== -1 ? cols[emailIdx] || undefined : undefined,
        phone: phoneIdx !== -1 ? cols[phoneIdx] || undefined : undefined,
        membership_valid_until: validIdx !== -1 ? cols[validIdx] || undefined : undefined,
        is_active: activeRaw !== "false" && activeRaw !== "0" && activeRaw !== "no",
      });
    }

    if (parsed.length === 0) {
      setError("No valid member rows found in CSV.");
    }
    setRows(parsed);
  };

  const handleImport = async () => {
    if (rows.length === 0 || loading) return;
    setLoading(true);
    setError(null);
    setResultMsg(null);

    const res = await bulkImportMembers(rows);
    setLoading(false);

    if (!res.success) {
      setError(res.error || "Import failed.");
    } else {
      setResultMsg(
        `Imported ${res.imported} member(s). Skipped ${res.skipped} duplicate/invalid row(s).`
      );
      setTimeout(() => {
        setRows([]);
        setFileName("");
        setResultMsg(null);
        onClose();
      }, 1500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                CSV Bulk Member Import
              </h3>
              <p className="text-xs text-slate-500">
                Upload a CSV file to onboard multiple members at once.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs">
          <span className="text-slate-600">
            Required columns: <code className="font-mono font-semibold">reg_no, full_name</code>
          </span>
          <button
            type="button"
            onClick={downloadTemplate}
            className="inline-flex items-center gap-1.5 text-indigo-600 hover:text-indigo-700 font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Sample CSV</span>
          </button>
        </div>

        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-6 cursor-pointer transition-colors bg-slate-50/50">
          <Upload className="w-7 h-7 text-indigo-500 mb-2" />
          <span className="text-sm font-semibold text-slate-700">
            {fileName || "Click to choose a .csv file"}
          </span>
          <span className="text-xs text-slate-400 mt-1">
            Duplicates by Registration No are automatically skipped
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {resultMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{resultMsg}</span>
          </div>
        )}

        {rows.length > 0 && (
          <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                <tr>
                  <th className="px-3 py-2">Reg No</th>
                  <th className="px-3 py-2">Full Name</th>
                  <th className="px-3 py-2">Phone</th>
                  <th className="px-3 py-2">Valid Until</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.slice(0, 20).map((r, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-1.5 font-mono font-semibold text-slate-800">
                      {r.reg_no}
                    </td>
                    <td className="px-3 py-1.5 text-slate-700">{r.full_name}</td>
                    <td className="px-3 py-1.5 text-slate-500">{r.phone || "—"}</td>
                    <td className="px-3 py-1.5 text-slate-500">
                      {r.membership_valid_until || "Lifetime"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length > 20 && (
              <div className="px-3 py-1.5 text-[11px] text-slate-400 bg-slate-50 border-t">
                Showing first 20 of {rows.length} rows
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={rows.length === 0 || loading}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Import {rows.length > 0 ? `(${rows.length})` : ""}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
