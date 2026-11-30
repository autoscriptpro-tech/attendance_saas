"use client";

import { useRouter } from "next/navigation";
import { CalendarRange, Download, Printer } from "lucide-react";

interface RegisterMember {
  id: string;
  reg_no: string;
  full_name: string;
  created_at: string;
  is_active: boolean;
}

interface RegisterLog {
  member_id: string;
  scanned_at: string;
}

interface RegisterClientProps {
  tenantName: string;
  month: string;
  workingDays: number[];
  holidays: string[];
  members: RegisterMember[];
  logs: RegisterLog[];
}

export default function RegisterClient({
  tenantName,
  month,
  workingDays,
  holidays,
  members,
  logs,
}: RegisterClientProps) {
  const router = useRouter();
  const [yearStr, monStr] = month.split("-");
  const year = parseInt(yearStr, 10);
  const monthIndex = parseInt(monStr, 10) - 1;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const workingSet = new Set(workingDays);
  const holidaySet = new Set(holidays);
  const todayStr = new Date().toISOString().split("T")[0];

  // Build map: member_id -> Set of YYYY-MM-DD present dates
  const presentMap = new Map<string, Set<string>>();
  for (const log of logs) {
    const dateKey = new Date(log.scanned_at).toISOString().split("T")[0];
    if (!presentMap.has(log.member_id)) {
      presentMap.set(log.member_id, new Set());
    }
    presentMap.get(log.member_id)!.add(dateKey);
  }

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const dayNum = i + 1;
    const dateStr = `${yearStr}-${monStr}-${String(dayNum).padStart(2, "0")}`;
    const dow = new Date(year, monthIndex, dayNum).getDay();
    const isHoliday = !workingSet.has(dow) || holidaySet.has(dateStr);
    const isFuture = dateStr > todayStr;
    return { dayNum, dateStr, isHoliday, isFuture };
  });

  const rows = members.map((member) => {
    const joinDateStr = new Date(member.created_at).toISOString().split("T")[0];
    const memberPresent = presentMap.get(member.id) || new Set<string>();
    let presentCount = 0;
    let absentCount = 0;

    const cells = days.map((d) => {
      if (d.isHoliday) return "H";
      if (d.isFuture || d.dateStr < joinDateStr) return "·";
      if (memberPresent.has(d.dateStr)) {
        presentCount++;
        return "P";
      }
      absentCount++;
      return "A";
    });

    const denom = presentCount + absentCount;
    const rate = denom > 0 ? Math.round((presentCount / denom) * 100) : 0;
    return { member, cells, presentCount, absentCount, rate };
  });

  const exportCsv = () => {
    const headers = [
      "Reg No",
      "Full Name",
      ...days.map((d) => String(d.dayNum)),
      "Present",
      "Absent",
      "Rate %",
    ];
    const csvRows = rows.map((r) => [
      `"${r.member.reg_no.replace(/"/g, '""')}"`,
      `"${r.member.full_name.replace(/"/g, '""')}"`,
      ...r.cells.map((c) => `"${c}"`),
      `"${r.presentCount}"`,
      `"${r.absentCount}"`,
      `"${r.rate}%"`,
    ]);
    const csv = [headers.join(","), ...csvRows.map((x) => x.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance_register_${month}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm no-print">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <CalendarRange className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Monthly Attendance Register
            </h2>
            <p className="text-xs text-slate-500">
              {tenantName} &bull; P = Present, A = Absent, H = Holiday/Off ({days.filter((d) => d.isHoliday).length} days), · = N/A
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="month"
            value={month}
            onChange={(e) => {
              if (e.target.value) {
                router.push(`/dashboard/register?month=${e.target.value}`);
              }
            }}
            className="px-3 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 bg-white"
          />

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print</span>
          </button>

          <button
            onClick={exportCsv}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-[11px] border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2.5 text-left border-r border-slate-200 min-w-[160px]">
                  Member
                </th>
                {days.map((d) => (
                  <th
                    key={d.dayNum}
                    className={`px-1.5 py-2.5 min-w-[26px] ${
                      d.isHoliday ? "bg-amber-50/70 text-amber-700" : ""
                    }`}
                  >
                    {d.dayNum}
                  </th>
                ))}
                <th className="px-2.5 py-2.5 bg-emerald-50 text-emerald-700 border-l border-slate-200">
                  P
                </th>
                <th className="px-2.5 py-2.5 bg-rose-50 text-rose-700">A</th>
                <th className="px-2.5 py-2.5 bg-indigo-50 text-indigo-700">%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={days.length + 4}
                    className="py-10 text-center text-slate-400 text-sm"
                  >
                    No members found for this organization.
                  </td>
                </tr>
              ) : (
                rows.map(({ member, cells, presentCount, absentCount, rate }) => (
                  <tr key={member.id} className="hover:bg-slate-50/70">
                    <td className="sticky left-0 z-10 bg-white px-3 py-2 text-left border-r border-slate-200">
                      <div className="font-semibold text-slate-900 truncate max-w-[150px]">
                        {member.full_name}
                      </div>
                      <div className="font-mono text-[10px] text-slate-500">
                        {member.reg_no}
                      </div>
                    </td>
                    {cells.map((c, idx) => (
                      <td
                        key={idx}
                        className={`px-1 py-2 font-bold ${
                          c === "P"
                            ? "text-emerald-700 bg-emerald-50/40"
                            : c === "A"
                            ? "text-rose-600 bg-rose-50/30"
                            : c === "H"
                            ? "text-amber-600 bg-amber-50/40"
                            : "text-slate-300"
                        }`}
                      >
                        {c}
                      </td>
                    ))}
                    <td className="px-2.5 py-2 font-bold text-emerald-700 border-l border-slate-200">
                      {presentCount}
                    </td>
                    <td className="px-2.5 py-2 font-bold text-rose-600">
                      {absentCount}
                    </td>
                    <td className="px-2.5 py-2 font-bold text-indigo-700">
                      {rate}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
