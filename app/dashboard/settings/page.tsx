import { redirect } from "next/navigation";
import { and, desc, eq, notInArray } from "drizzle-orm";
import { getDb } from "@/db";
import { audit_logs, users } from "@/db/schema";
import { getTenantContext } from "@/lib/tenant-auth";
import { isMailerConfigured } from "@/lib/mailer";
import SettingsClient from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

const SUPER_ADMIN_ACTIONS = [
  "tenant.create",
  "tenant.license_extend",
  "tenant.license_set_date",
  "tenant.license_revoke",
  "tenant.checkout_toggle",
  "tenant.delete",
];

export default async function SettingsPage() {
  const ctx = await getTenantContext();
  if (!ctx) {
    redirect("/login?error=no_tenant_assigned");
  }
  if (ctx.isStaff) {
    redirect("/dashboard/scanner");
  }

  const { tenant } = ctx;
  const db = getDb();

  const [staffUsers, recentAudits] = await Promise.all([
    db
      .select({
        id: users.id,
        email: users.email,
        role: users.role,
        is_active: users.is_active,
        created_at: users.created_at,
      })
      .from(users)
      .where(
        and(eq(users.tenant_id, tenant.id), eq(users.role, "tenant_staff"))
      )
      .orderBy(desc(users.created_at)),
    db
      .select()
      .from(audit_logs)
      .where(
        and(
          eq(audit_logs.tenant_id, tenant.id),
          notInArray(audit_logs.action, SUPER_ADMIN_ACTIONS)
        )
      )
      .orderBy(desc(audit_logs.created_at))
      .limit(25),
  ]);

  return (
    <SettingsClient
      tenant={tenant}
      staffUsers={staffUsers}
      auditLogs={recentAudits}
      mailerConfigured={isMailerConfigured({
        user: tenant.smtp_email,
        pass: tenant.smtp_app_password,
      })}
    />
  );
}
