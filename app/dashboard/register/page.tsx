import { redirect } from "next/navigation";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { attendance_logs, members as membersTable } from "@/db/schema";
import { getTenantContext } from "@/lib/tenant-auth";
import RegisterClient from "@/components/RegisterClient";

export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams?: { month?: string };
}) {
  const ctx = await getTenantContext();
  if (!ctx) {
    redirect("/login?error=no_tenant_assigned");
  }
  if (ctx.isStaff) {
    redirect("/dashboard/scanner");
  }

  const { tenant } = ctx;
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthParam =
    searchParams?.month && /^\d{4}-\d{2}$/.test(searchParams.month)
      ? searchParams.month
      : defaultMonth;

  const [yearStr, monStr] = monthParam.split("-");
  const year = parseInt(yearStr, 10);
  const monthIndex = parseInt(monStr, 10) - 1;

  const monthStart = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0));
  const monthEnd = new Date(Date.UTC(year, monthIndex + 1, 0, 23, 59, 59, 999));

  const db = getDb();
  const [members, monthLogs] = await Promise.all([
    db
      .select({
        id: membersTable.id,
        reg_no: membersTable.reg_no,
        full_name: membersTable.full_name,
        created_at: membersTable.created_at,
        is_active: membersTable.is_active,
      })
      .from(membersTable)
      .where(eq(membersTable.tenant_id, tenant.id))
      .orderBy(asc(membersTable.full_name)),
    db
      .select({
        member_id: attendance_logs.member_id,
        scanned_at: attendance_logs.scanned_at,
      })
      .from(attendance_logs)
      .where(
        and(
          eq(attendance_logs.tenant_id, tenant.id),
          eq(attendance_logs.scan_status, "success"),
          gte(attendance_logs.scanned_at, monthStart.toISOString()),
          lte(attendance_logs.scanned_at, monthEnd.toISOString())
        )
      ),
  ]);

  return (
    <RegisterClient
      tenantName={tenant.name}
      month={monthParam}
      workingDays={tenant.working_days || [1, 2, 3, 4, 5, 6]}
      holidays={tenant.holidays || []}
      members={members}
      logs={monthLogs}
    />
  );
}
