"use client";

import { useRef, useState } from "react";
import QRCode from "react-qr-code";
import { Member } from "@/types/database.types";
import { formatDateOnly } from "@/lib/utils";
import {
  X,
  Printer,
  Download,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  Building2,
  Calendar,
  Sparkles,
  Phone,
  Link2,
  MessageCircle,
} from "lucide-react";

interface QrCodeModalProps {
  member: Member;
  tenantName: string;
  onClose: () => void;
}

export default function QrCodeModal({ member, tenantName, onClose }: QrCodeModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyPassLink = async () => {
    if (!member.pass_token) return;
    const url = `${window.location.origin}/pass/${member.pass_token}`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleWhatsAppShare = () => {
    if (!member.pass_token) return;
    const passUrl = `${window.location.origin}/pass/${member.pass_token}`;
    const msg = `Hi ${member.full_name}, here is your ${tenantName} Digital Attendance Pass (${member.reg_no}): ${passUrl}`;
    const digits = (member.phone || "").replace(/\D/g, "");
    const waUrl = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };
  const [copied, setCopied] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleCopyRegNo = () => {
    navigator.clipboard.writeText(member.reg_no);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadSVG = () => {
    const svgElement = document.getElementById(`qr-svg-${member.id}`);
    if (!svgElement) return;

    const svgData = new XMLSerializer().serializeToString(svgElement);
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const svgUrl = URL.createObjectURL(svgBlob);

    const downloadLink = document.createElement("a");
    downloadLink.href = svgUrl;
    downloadLink.download = `PASS_${member.reg_no}_${member.full_name.replace(/\s+/g, "_")}.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(svgUrl);
  };

  // Get first letter for avatar
  const initials = member.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-150 overflow-y-auto">
      <div className="w-full max-w-sm sm:max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-6">
        {/* Modal Top Bar - Hidden when printing */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between no-print bg-slate-50/80">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">
              Official Identity Pass
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* The Printable ID Card Container */}
        <div className="p-5 sm:p-6 bg-slate-100/60 flex justify-center">
          <div
            ref={cardRef}
            className="w-full max-w-[340px] bg-white rounded-2xl shadow-lg border border-slate-200/80 overflow-hidden print-card relative flex flex-col"
          >
            {/* Lanyard Punch Hole Accent (Decorative) */}
            <div className="no-print absolute top-2 left-1/2 -translate-x-1/2 w-10 h-1.5 rounded-full bg-slate-300/60" />

            {/* Header: Organization Brand Ribbon */}
            <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-indigo-800 text-white px-5 pt-5 pb-4 text-center relative overflow-hidden">
              {/* Subtle background pattern */}
              <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:10px_10px]" />

              <div className="relative z-10">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm text-[10px] font-semibold tracking-wider uppercase text-indigo-100 mb-1 border border-white/20">
                  <Building2 className="w-3 h-3 text-indigo-200" />
                  <span>{tenantName}</span>
                </div>
                <h4 className="font-extrabold text-sm uppercase tracking-widest text-white drop-shadow-sm">
                  Access &amp; Attendance Pass
                </h4>
              </div>
            </div>

            {/* Member Profile Block */}
            <div className="px-5 pt-4 pb-2 text-center bg-white">
              {/* Avatar or Initials */}
              <div className="mx-auto w-14 h-14 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-400 text-white flex items-center justify-center font-bold text-sm shadow-md shadow-indigo-600/20 mb-2 ring-3 ring-indigo-50 overflow-hidden">
                {member.photo_url ? (
                  <img
                    src={member.photo_url}
                    alt={member.full_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>

              <h2 className="text-lg font-bold text-slate-900 tracking-tight leading-tight">
                {member.full_name}
              </h2>

              {member.phone && (
                <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1 mt-0.5">
                  <Phone className="w-3 h-3 text-slate-400" />
                  <span>{member.phone}</span>
                </p>
              )}
            </div>

            {/* QR Code Presentation Box */}
            <div className="px-5 py-3 flex flex-col items-center justify-center bg-white">
              <div className="p-3.5 bg-white rounded-2xl border-2 border-slate-200/90 shadow-sm flex flex-col items-center justify-center relative group">
                {/* QR Code strictly encoding ONLY reg_no string */}
                <QRCode
                  id={`qr-svg-${member.id}`}
                  value={member.reg_no}
                  size={175}
                  level="H"
                  style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                />
              </div>

              {/* Registration Number Pill - Centered below QR */}
              <div className="mt-3.5 w-full flex items-center justify-center">
                <div className="inline-flex items-center justify-between gap-3 px-4 py-1.5 bg-slate-900 text-white rounded-xl shadow-xs border border-slate-800">
                  <div className="text-left">
                    <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-semibold leading-none">
                      Registration ID
                    </span>
                    <span className="font-mono text-sm font-bold tracking-wider text-indigo-300">
                      {member.reg_no}
                    </span>
                  </div>
                  <button
                    onClick={handleCopyRegNo}
                    className="no-print p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    title="Copy Reg No"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Status & Validity Grid */}
            <div className="mx-5 mb-4 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 grid grid-cols-2 gap-2 text-center text-xs">
              <div className="border-r border-slate-200/80 pr-2">
                <span className="block text-[10px] uppercase font-semibold text-slate-400">
                  Membership
                </span>
                <span className="font-bold inline-flex items-center justify-center gap-1 mt-0.5">
                  {member.is_active ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Active</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      <span className="text-amber-700">Inactive</span>
                    </>
                  )}
                </span>
              </div>

              <div className="pl-2">
                <span className="block text-[10px] uppercase font-semibold text-slate-400">
                  Valid Until
                </span>
                <span className="font-bold text-slate-700 inline-flex items-center justify-center gap-1 mt-0.5">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  <span>
                    {member.membership_valid_until
                      ? formatDateOnly(member.membership_valid_until)
                      : "Permanent"}
                  </span>
                </span>
              </div>
            </div>

            {/* Bottom Security Band */}
            <div className="bg-slate-100/80 px-4 py-2 border-t border-slate-200/60 text-center flex items-center justify-between text-[9px] text-slate-400 font-mono uppercase tracking-wider">
              <span>Verified ID Pass</span>
              <span className="flex items-center gap-1 text-slate-500 font-semibold">
                <Shield className="w-3 h-3 text-indigo-600" />
                <span>AttendanceTracker</span>
              </span>
            </div>
          </div>
        </div>

        {/* Modal Action Footer - Hidden when printing */}
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
          {member.pass_token && (
            <button
              onClick={handleCopyPassLink}
              className="flex-1 py-2.5 px-3 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>{copiedLink ? "Copied!" : "Pass Link"}</span>
            </button>
          )}

          {member.pass_token && (
            <button
              onClick={handleWhatsAppShare}
              className="flex-1 py-2.5 px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              title="Share pass link on WhatsApp"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
          )}

          <button
            onClick={handleDownloadSVG}
            className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Save SVG</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex-1 py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-indigo-600/20"
          >
            <Printer className="w-4 h-4" />
            <span>Print Badge</span>
          </button>
        </div>
      </div>
    </div>
  );
}
