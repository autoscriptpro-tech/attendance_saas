import { redirect } from "next/navigation";
import { and, asc, desc, eq, gte, lte, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { attendance_logs, members } from "@/db/schema";
import { getTenantContext } from "@/lib/tenant-auth";
import LogsClient from "@/components/LogsClient";
import { AttendanceLog } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function LogsPage({
  searchParams,
}: {
  searchParams?: { from?: string; to?: string; member?: string };
}) {
  const ctx = await getTenantContext();

  if (!ctx) {
    redirect("/login?error=no_tenant_assigned");
  }
  if (ctx.isStaff) {
    redirect("/dashboard/scanner");
  }

  const { tenant } = ctx;
  const db = getDb();

  const fromParam = searchParams?.from?.trim() || "";
  const toParam = searchParams?.to?.trim() || "";
  const memberParam = searchParams?.member?.trim() || "";

  const conditions: SQL[] = [eq(attendance_logs.tenant_id, tenant.id)];
  if (fromParam && /^\d{4}-\d{2}-\d{2}$/.test(fromParam)) {
    conditions.push(gte(attendance_logs.scanned_at, `${fromParam}T00:00:00.000Z`));
  }
  if (toParam && /^\d{4}-\d{2}-\d{2}$/.test(toParam)) {
    conditions.push(lte(attendance_logs.scanned_at, `${toParam}T23:59:59.999Z`));
  }
  if (memberParam) {
    conditions.push(eq(attendance_logs.member_id, memberParam));
  }

  const [rawLogs, memberOptions] = await Promise.all([
    db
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
      .where(and(...conditions))
      .orderBy(desc(attendance_logs.scanned_at))
      .limit(1000),
    db
      .select({
        id: members.id,
        reg_no: members.reg_no,
        full_name: members.full_name,
      })
      .from(members)
      .where(eq(members.tenant_id, tenant.id))
      .orderBy(asc(members.full_name))
      .limit(500),
  ]);

  const logs: AttendanceLog[] = rawLogs.map((item) => ({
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
    <LogsClient
      logs={logs}
      memberOptions={memberOptions}
      initialFrom={fromParam}
      initialTo={toParam}
      initialMember={memberParam}
    />
  );
}
