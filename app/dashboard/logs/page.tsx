import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { attendance_logs, members } from "@/db/schema";
import { getTenantContext } from "@/lib/tenant-auth";
import LogsClient from "@/components/LogsClient";
import { AttendanceLog } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function LogsPage() {
  const ctx = await getTenantContext();

  if (!ctx) {
    redirect("/login?error=no_tenant_assigned");
  }
  if (ctx.isStaff) {
    redirect("/dashboard/scanner");
  }

  const { tenant } = ctx;
  const db = getDb();

  const rawLogs = await db
    .select({
      id: attendance_logs.id,
      tenant_id: attendance_logs.tenant_id,
      member_id: attendance_logs.member_id,
      scanned_at: attendance_logs.scanned_at,
      scan_status: attendance_logs.scan_status,
      scan_type: attendance_logs.scan_type,
      member_full_name: members.full_name,
      member_reg_no: members.reg_no,
      member_phone: members.phone,
    })
    .from(attendance_logs)
    .leftJoin(members, eq(attendance_logs.member_id, members.id))
    .where(eq(attendance_logs.tenant_id, tenant.id))
    .orderBy(desc(attendance_logs.scanned_at))
    .limit(100);

  const logs: AttendanceLog[] = rawLogs.map((item) => ({
    id: item.id,
    tenant_id: item.tenant_id,
    member_id: item.member_id,
    scanned_at: item.scanned_at,
    scan_status: item.scan_status,
    scan_type: item.scan_type,
    members: item.member_reg_no
      ? {
          full_name: item.member_full_name || "",
          reg_no: item.member_reg_no,
          phone: item.member_phone,
        }
      : null,
  }));

  return <LogsClient logs={logs} />;
}
