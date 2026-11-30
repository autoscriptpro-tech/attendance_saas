"use client";

import { useState } from "react";
import { Member } from "@/types/database.types";
import { formatDateOnly, getDaysRemaining } from "@/lib/utils";
import { sendExpiryDigestEmail, sendStudentExpiryEmails } from "@/app/dashboard/actions";
import {
  AlertTriangle,
  MessageCircle,
  Mail,
  Loader2,
  CheckCircle2,
  Clock,
} from "lucide-react";

interface ExpiryAlertsCardProps {
  members: Member[];
  tenantName: string;
  mailerConfigured: boolean;
}

export default function ExpiryAlertsCard({
  members,
  tenantName,
  mailerConfigured,
}: ExpiryAlertsCardProps) {
  const [sending, setSending] = useState(false);
  const [sendingStudents, setSendingStudents] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const alertMembers = members
    .filter((m) => {
      if (!m.is_active || !m.membership_valid_until) return false;
      const days = getDaysRemaining(m.membership_valid_until);
      return days <= 7;
    })
    .sort((a, b) => {
      return (
        new Date(a.membership_valid_until!).getTime() -
        new Date(b.membership_valid_until!).getTime()
      );
    });

  if (alertMembers.length === 0) return null;

  const openWhatsAppReminder = (member: Member) => {
    const days = getDaysRemaining(member.membership_valid_until!);
    const expiryDate = formatDateOnly(member.membership_valid_until);
    const statusText =
      days <= 0
        ? `expired on ${expiryDate}`
        : `expires in ${days} day${days === 1 ? "" : "s"} (on ${expiryDate})`;
    const passUrl = member.pass_token
      ? ` Digital Pass: ${window.location.origin}/pass/${member.pass_token}`
      : "";
    const msg = `Hi ${member.full_name}, your ${tenantName} membership (${member.reg_no}) ${statusText}. Please renew to continue uninterrupted check-ins.${passUrl}`;

    const digits = (member.phone || "").replace(/\D/g, "");
    const url = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleSendDigest = async () => {
    setSending(true);
    setStatusMsg(null);
    const res = await sendExpiryDigestEmail();
    setSending(false);
    setStatusMsg(
      res.success
        ? { type: "success", text: "Expiry digest email sent to your inbox." }
        : { type: "error", text: res.error || "Failed to send email." }
    );
  };

  const handleEmailStudents = async () => {
    setSendingStudents(true);
    setStatusMsg(null);
    const res = await sendStudentExpiryEmails();
    setSendingStudents(false);
    setStatusMsg(
      res.success
        ? {
            type: "success",
            text: `Sent renewal reminder email to ${res.sentCount} student(s).`,
          }
        : { type: "error", text: res.error || "Failed to send student emails." }
    );
  };

  return (
    <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500 text-white shadow-xs">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-amber-950">
              Membership Expiry Alerts ({alertMembers.length})
            </h3>
            <p className="text-xs text-amber-800/80">
              Active members expired or expiring within 7 days. Send a 1-click WhatsApp reminder.
            </p>
          </div>
        </div>

        {mailerConfigured && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleEmailStudents}
              disabled={sendingStudents}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {sendingStudents ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Mail className="w-3.5 h-3.5" />
              )}
              <span>{sendingStudents ? "Emailing..." : "Email Students (≤3d)"}</span>
            </button>

            <button
              type="button"
              onClick={handleSendDigest}
              disabled={sending}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-amber-100/70 border border-amber-300 text-amber-950 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {sending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Mail className="w-3.5 h-3.5 text-amber-700" />
              )}
              <span>{sending ? "Sending..." : "Email Me Digest"}</span>
            </button>
          </div>
        )}
      </div>

      {statusMsg && (
        <div
          className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
            statusMsg.type === "success"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : "bg-rose-50 border border-rose-200 text-rose-800"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="bg-white border border-amber-200/80 rounded-xl divide-y divide-slate-100 max-h-60 overflow-y-auto">
        {alertMembers.map((member) => {
          const days = getDaysRemaining(member.membership_valid_until!);
          const isExpired = days <= 0;

          return (
            <div
              key={member.id}
              className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <span className="font-mono font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded">
                  {member.reg_no}
                </span>
                <span className="font-semibold text-slate-900">
                  {member.full_name}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold ${
                    isExpired
                      ? "bg-rose-50 text-rose-700 border border-rose-200"
                      : "bg-amber-50 text-amber-800 border border-amber-200"
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  {isExpired
                    ? `Expired (${formatDateOnly(member.membership_valid_until)})`
                    : `${days}d left (${formatDateOnly(member.membership_valid_until)})`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => openWhatsAppReminder(member)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Reminder</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
