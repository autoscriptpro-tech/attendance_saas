import { redirect } from "next/navigation";
import { and, desc, eq, gte } from "drizzle-orm";
import { getDb } from "@/db";
import { attendance_logs, members, tenants } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import ScannerClient from "@/components/ScannerClient";
import { AttendanceLog } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function ScannerPage() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  const db = getDb();
  const [tenant] = await db
    .select({
      id: tenants.id,
      name: tenants.name,
      valid_until: tenants.valid_until,
    })
    .from(tenants)
    .where(eq(tenants.admin_user_id, user.id))
    .limit(1);

  if (!tenant) {
    redirect("/login?error=no_tenant_assigned");
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const rawLogs = await db
    .select({
      id: attendance_logs.id,
      tenant_id: attendance_logs.tenant_id,
      member_id: attendance_logs.member_id,
      scanned_at: attendance_logs.scanned_at,
      scan_status: attendance_logs.scan_status,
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
    .limit(20);

  const initialLogs: AttendanceLog[] = rawLogs.map((item) => ({
    id: item.id,
    tenant_id: item.tenant_id,
    member_id: item.member_id,
    scanned_at: item.scanned_at,
    scan_status: item.scan_status,
    members: item.member_reg_no
      ? {
          full_name: item.member_full_name || "",
          reg_no: item.member_reg_no,
          phone: item.member_phone,
        }
      : null,
  }));

  return <ScannerClient initialLogs={initialLogs} tenantName={tenant.name} />;
}
