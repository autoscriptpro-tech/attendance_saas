import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import QRCode from "react-qr-code";
import { getDb } from "@/db";
import { attendance_logs, members, tenants } from "@/db/schema";
import { formatDateOnly, isDateExpired } from "@/lib/utils";
import { CheckCircle2, XCircle, AlertTriangle, ShieldCheck, Calendar, QrCode } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PublicMemberPassPage({
  params,
}: {
  params: { token: string };
}) {
  const db = getDb();

  const [member] = await db
    .select()
    .from(members)
    .where(eq(members.pass_token, params.token))
    .limit(1);

  if (!member) {
    notFound();
  }

  const [tenant] = await db
    .select()
    .from(tenants)
    .where(eq(tenants.id, member.tenant_id))
    .limit(1);

  if (!tenant) {
    notFound();
  }

  const logs = await db
    .select()
    .from(attendance_logs)
    .where(
      and(
        eq(attendance_logs.tenant_id, tenant.id),
        eq(attendance_logs.member_id, member.id)
      )
    )
    .orderBy(desc(attendance_logs.scanned_at));

  // Compute attendance rate using tenant's custom working_days and holidays
  const workingDaysSet = new Set(tenant.working_days || [1, 2, 3, 4, 5, 6]);
  const holidaysSet = new Set(tenant.holidays || []);

  const joinDate = new Date(member.created_at);
  const today = new Date();
  const start = new Date(joinDate.getFullYear(), joinDate.getMonth(), joinDate.getDate());
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  let workingDays = 0;
  const cursor = new Date(start);
  while (cursor <= end) {
    const isoDate = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
    if (workingDaysSet.has(cursor.getDay()) && !holidaysSet.has(isoDate)) {
      workingDays++;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  workingDays = Math.max(1, workingDays);

  const presentDays = new Set(
    logs
      .filter((l) => l.scan_status === "success")
      .map((l) => new Date(l.scanned_at).toISOString().split("T")[0])
  ).size;

  const attendanceRate = Math.min(100, Math.round((presentDays / workingDays) * 1000) / 10);
  const membershipExpired =
    member.membership_valid_until && isDateExpired(member.membership_valid_until);
  const tenantExpired = isDateExpired(tenant.valid_until);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
        {/* Card Header */}
        <div className="bg-indigo-600 px-6 py-5 text-white flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-indigo-200 font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Digital Member Pass</span>
            </div>
            <h1 className="text-lg font-bold leading-tight mt-0.5">{tenant.name}</h1>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
            <QrCode className="w-5 h-5" />
          </div>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col items-center text-center">
          {member.photo_url && (
            <img
              src={member.photo_url}
              alt={member.full_name}
              className="w-16 h-16 rounded-full object-cover border-2 border-indigo-100 shadow-sm mb-2"
            />
          )}
          <h2 className="text-xl font-bold text-slate-900">{member.full_name}</h2>
          <div className="mt-1 font-mono text-xs font-bold bg-slate-100 text-indigo-900 px-3 py-1 rounded-lg border border-slate-200">
            {member.reg_no}
          </div>

          {/* Status Pill */}
          <div className="mt-3">
            {!member.is_active || tenantExpired ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                <XCircle className="w-3.5 h-3.5" />
                Inactive / Suspended
              </span>
            ) : membershipExpired ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                <AlertTriangle className="w-3.5 h-3.5" />
                Membership Expired
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Active Member
              </span>
            )}
          </div>

          {/* QR Code */}
          <div className="mt-5 p-4 bg-white rounded-2xl border-2 border-slate-200 shadow-sm">
            <QRCode value={member.reg_no} size={180} level="H" />
          </div>

          {/* Stats */}
          <div className="mt-6 w-full grid grid-cols-2 gap-3 text-left">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Days Present
              </div>
              <div className="text-lg font-bold text-slate-900 mt-0.5">
                {presentDays}{" "}
                <span className="text-xs font-normal text-slate-500">
                  / {workingDays}
                </span>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Attendance Rate
              </div>
              <div className="text-lg font-bold text-indigo-600 mt-0.5">
                {attendanceRate}%
              </div>
            </div>
          </div>

          <div className="mt-4 w-full flex items-center justify-center gap-1.5 text-xs text-slate-500 pt-3 border-t border-slate-100">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              Valid Until:{" "}
              <strong className="text-slate-700">
                {member.membership_valid_until
                  ? formatDateOnly(member.membership_valid_until)
                  : "Lifetime"}
              </strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
