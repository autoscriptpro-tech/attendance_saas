import { redirect } from "next/navigation";
import { and, desc, eq, gte } from "drizzle-orm";
import { getDb } from "@/db";
import { attendance_logs, members } from "@/db/schema";
import { getTenantContext } from "@/lib/tenant-auth";
import ScannerClient from "@/components/ScannerClient";
import { AttendanceLog } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function ScannerPage() {
  const ctx = await getTenantContext();

  if (!ctx) {
    redirect("/login?error=no_tenant_assigned");
  }

  const { tenant } = ctx;
  const db = getDb();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const rawLogs = await db
    .select({
      id: attendance_logs.id,
      tenant_id: attendance_logs.tenant_id,
      member_id: attendance_logs.member_id,
      scanned_at: attendance_logs.scanned_at,
      scan_status: attendance_logs.scan_status,
      scan_type: attendance_logs.scan_type,
      scanned_by_email: attendance_logs.scanned_by_email,
      member_full_name: members.full_name,
      member_reg_no: members.reg_no,
      member_phone: members.phone,
    })
    .from(attendance_logs)
    .leftJoin(members, eq(attendance_logs.member_id, members.id))
    .where(
      and(
        eq(attendance_logs.tenant_id, tenant.id),
        gte(attendance_logs.scanned_at, todayStart.toISOString())
      )
    )
    .orderBy(desc(attendance_logs.scanned_at))
    .limit(200);

  const initialLogs: AttendanceLog[] = rawLogs.map((item) => ({
    id: item.id,
    tenant_id: item.tenant_id,
    member_id: item.member_id,
    scanned_at: item.scanned_at,
    scan_status: item.scan_status,
    scan_type: item.scan_type,
    scanned_by_email: item.scanned_by_email,
    members: item.member_reg_no
      ? {
          full_name: item.member_full_name || "",
          reg_no: item.member_reg_no,
          phone: item.member_phone,
        }
      : null,
  }));

  return (
    <ScannerClient
      initialLogs={initialLogs}
      tenantName={tenant.name}
      enableCheckout={tenant.enable_checkout}
    />
  );
}
