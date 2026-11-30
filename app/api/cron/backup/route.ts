import { NextResponse } from "next/server";
import { desc, eq, gte } from "drizzle-orm";
import { getDb } from "@/db";
import { attendance_logs, members, tenants, users } from "@/db/schema";
import { uploadObject } from "@/lib/storage";
import { recordAuditLog } from "@/lib/audit";
import { isMailerConfigured, sendEmail } from "@/lib/mailer";
import { formatDateOnly, getDaysRemaining } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const db = getDb();
    const activeTenants = await db
      .select()
      .from(tenants)
      .where(gte(tenants.valid_until, new Date().toISOString()));

    const dateTag = new Date().toISOString().split("T")[0];
    const backedUp: string[] = [];
    const alertsSent: string[] = [];

    for (const tenant of activeTenants) {
      const [tenantMembers, tenantLogs] = await Promise.all([
        db.select().from(members).where(eq(members.tenant_id, tenant.id)),
        db
          .select()
          .from(attendance_logs)
          .where(eq(attendance_logs.tenant_id, tenant.id))
          .orderBy(desc(attendance_logs.scanned_at)),
      ]);

      const payload = JSON.stringify({
        exportedAt: new Date().toISOString(),
        tenant: { id: tenant.id, name: tenant.name },
        membersCount: tenantMembers.length,
        logsCount: tenantLogs.length,
        members: tenantMembers,
        attendance_logs: tenantLogs,
      });

      const key = `backups/${tenant.id}/${dateTag}.json`;
      await uploadObject(key, payload, "application/json");
      await recordAuditLog({
        tenantId: tenant.id,
        actorEmail: "system@cron",
        action: "backup.scheduled",
        target: key,
        details: `members=${tenantMembers.length}, logs=${tenantLogs.length}`,
      });
      backedUp.push(tenant.id);

      // Automated Expiry Alert Email (if tenant or global Gmail SMTP is configured)
      const smtp = { user: tenant.smtp_email, pass: tenant.smtp_app_password };
      if (isMailerConfigured(smtp) && tenant.admin_user_id) {
        const expiringMembers = tenantMembers.filter((m) => {
          if (!m.is_active || !m.membership_valid_until) return false;
          const d = getDaysRemaining(m.membership_valid_until);
          return d >= 0 && d <= 3;
        });
        const tenantDaysLeft = getDaysRemaining(tenant.valid_until);

        if (expiringMembers.length > 0 || tenantDaysLeft <= 3) {
          const [adminUser] = await db
            .select({ email: users.email })
            .from(users)
            .where(eq(users.id, tenant.admin_user_id))
            .limit(1);

          if (adminUser?.email) {
            const parts: string[] = [];
            if (tenantDaysLeft <= 3) {
              parts.push(
                `Notice: Your organization license for ${tenant.name} expires in ${tenantDaysLeft} day(s) on ${formatDateOnly(tenant.valid_until)}.`
              );
            }
            if (expiringMembers.length > 0) {
              const memberLines = expiringMembers.map(
                (m) =>
                  `• ${m.full_name} (${m.reg_no}) — expires ${formatDateOnly(m.membership_valid_until)}`
              );
              parts.push(
                `Members expiring in the next 3 days:\n${memberLines.join("\n")}`
              );
            }

            await sendEmail({
              to: adminUser.email,
              subject: `[${tenant.name}] Daily Expiry Alert`,
              text: `Hello,\n\n${parts.join("\n\n")}\n\n— AttendanceTracker`,
              smtp,
            });

            await recordAuditLog({
              tenantId: tenant.id,
              actorEmail: "system@cron",
              action: "alerts.expiry_email_sent",
              target: adminUser.email,
              details: `expiring_members=${expiringMembers.length}, tenant_days_left=${tenantDaysLeft}`,
            });
            alertsSent.push(adminUser.email);
          }
        }

        // Send direct email alerts to students/members 3 days before expiry
        if (tenant.notify_members_before_expiry && expiringMembers.length > 0) {
          const appUrl = (
            process.env.NEXT_PUBLIC_APP_URL || "https://attedancesaas.vercel.app"
          ).replace(/\/+$/, "");
          let studentSent = 0;

          for (const m of expiringMembers) {
            if (!m.email) continue;
            const days = getDaysRemaining(m.membership_valid_until!);
            const passLink = m.pass_token ? `${appUrl}/pass/${m.pass_token}` : "";

            await sendEmail({
              to: m.email,
              subject: `[${tenant.name}] Membership Expires in ${days} Day(s)`,
              text: `Hi ${m.full_name},\n\nYour ${tenant.name} membership (${m.reg_no}) expires in ${days} day(s) on ${formatDateOnly(m.membership_valid_until)}.\nPlease renew to continue uninterrupted check-ins.${
                passLink ? `\n\nYour Digital Pass: ${passLink}` : ""
              }\n\n— ${tenant.name}`,
              smtp,
            });
            studentSent++;
          }

          if (studentSent > 0) {
            await recordAuditLog({
              tenantId: tenant.id,
              actorEmail: "system@cron",
              action: "alerts.student_expiry_emails_sent",
              target: `${studentSent} student(s)`,
              details: "automated 3-day pre-expiry reminder",
            });
          }
        }
      }
    }

    return NextResponse.json({
      ok: true,
      tenantsBackedUp: backedUp.length,
      alertsSent: alertsSent.length,
      date: dateTag,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Cron backup failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
