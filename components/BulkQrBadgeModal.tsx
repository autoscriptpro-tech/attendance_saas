"use client";

import QRCode from "react-qr-code";
import { Member } from "@/types/database.types";
import { formatDateOnly } from "@/lib/utils";
import { Printer, X, QrCode } from "lucide-react";

interface BulkQrBadgeModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  tenantName: string;
}

export default function BulkQrBadgeModal({
  isOpen,
  onClose,
  members,
  tenantName,
}: BulkQrBadgeModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm overflow-y-auto p-4 sm:p-8 print:static print:bg-white print:p-0">
      <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden print:shadow-none print:border-0">
        {/* Controls Header (hidden when printing) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 no-print">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Bulk QR Identity Badge Sheet ({members.length} Cards)
              </h3>
              <p className="text-xs text-slate-500">
                Click Print / Save as PDF to export multi-card A4 sheets.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Multi-Card Grid */}
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print:grid-cols-3 print:gap-3 print:p-2">
          {members.map((member) => (
            <div
              key={member.id}
              className="border border-slate-300 rounded-2xl p-4 flex flex-col items-center text-center bg-white break-inside-avoid"
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                {tenantName}
              </div>
              {member.photo_url && (
                <img
                  src={member.photo_url}
                  alt={member.full_name}
                  className="w-11 h-11 rounded-full object-cover border border-slate-200 mt-1.5"
                />
              )}
              <div className="font-bold text-slate-900 text-sm mt-1 truncate w-full">
                {member.full_name}
              </div>
              <div className="mt-3 p-2.5 bg-white border border-slate-200 rounded-xl">
                <QRCode value={member.reg_no} size={112} level="M" />
              </div>
              <div className="mt-2.5 font-mono text-xs font-bold bg-slate-100 text-slate-900 px-2.5 py-0.5 rounded-md border border-slate-200">
                {member.reg_no}
              </div>
              <div className="mt-1.5 text-[10px] text-slate-500">
                Valid:{" "}
                {member.membership_valid_until
                  ? formatDateOnly(member.membership_valid_until)
                  : "Lifetime"}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
