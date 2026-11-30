"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { attendance_logs, members, tenants, users } from "@/db/schema";
import { getTenantContext } from "@/lib/tenant-auth";
import { recordAuditLog } from "@/lib/audit";
import { getPresignedDownloadUrl, uploadObject } from "@/lib/storage";
import { isMailerConfigured, sendEmail } from "@/lib/mailer";

async function requireTenantAdmin() {
  const ctx = await getTenantContext();
  if (!ctx) throw new Error("Unauthorized");
  if (ctx.isStaff) throw new Error("Forbidden: Tenant Admin access required.");
  return { ...ctx, db: getDb() };
}

export async function updateTenantSchedule(
  workingDays: number[],
  holidays: string[]
) {
  try {
    const { tenant, user, db } = await requireTenantAdmin();

    const cleanDays = Array.from(
      new Set(workingDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))
    ).sort();
    const cleanHolidays = Array.from(
      new Set(holidays.map((h) => h.trim()).filter((h) => /^\d{4}-\d{2}-\d{2}$/.test(h)))
    ).sort();

    await db
      .update(tenants)
      .set({
        working_days: cleanDays,
        holidays: cleanHolidays,
      })
      .where(eq(tenants.id, tenant.id));

    await recordAuditLog({
      tenantId: tenant.id,
      actorUserId: user.id,
      actorEmail: user.email,
      action: "tenant.schedule_update",
      target: tenant.name,
      details: `working_days=[${cleanDays.join(",")}], holidays=${cleanHolidays.length}`,
    });

    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard/profile");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update schedule.",
    };
  }
}

export async function createStaffUser(formData: FormData) {
  try {
    const { tenant, user, db } = await requireTenantAdmin();

    const email = (formData.get("email") as string)?.trim().toLowerCase();
    const password = (formData.get("password") as string)?.trim();

    if (!email || !password || password.length < 6) {
      return {
        success: false,
        error: "Valid email and password (min 6 chars) are required.",
      };
    }

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      return {
        success: false,
        error: `An account with email "${email}" already exists.`,
      };
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await db.insert(users).values({
      email,
      password_hash: passwordHash,
      role: "tenant_staff",
      tenant_id: tenant.id,
    });

    await recordAuditLog({
      tenantId: tenant.id,
      actorUserId: user.id,
      actorEmail: user.email,
      action: "staff.create",
      target: email,
      details: "role=tenant_staff (Scanner Gatekeeper)",
    });

    revalidatePath("/dashboard/settings");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create staff user.",
    };
  }
}

export async function deleteStaffUser(staffId: string) {
  try {
    const { tenant, user, db } = await requireTenantAdmin();

    const [staff] = await db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(
        and(
          eq(users.id, staffId),
          eq(users.tenant_id, tenant.id),
          eq(users.role, "tenant_staff")
        )
      )
      .limit(1);

    if (!staff) {
      return { success: false, error: "Staff account not found." };
    }

    await db.delete(users).where(eq(users.id, staffId));

    await recordAuditLog({
      tenantId: tenant.id,
      actorUserId: user.id,
      actorEmail: user.email,
      action: "staff.delete",
      target: staff.email,
    });

    revalidatePath("/dashboard/settings");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to remove staff.",
    };
  }
}

export async function toggleStaffStatus(staffId: string, currentActive: boolean) {
  try {
    const { tenant, user, db } = await requireTenantAdmin();

    const [staff] = await db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(
        and(
          eq(users.id, staffId),
          eq(users.tenant_id, tenant.id),
          eq(users.role, "tenant_staff")
        )
      )
      .limit(1);

    if (!staff) {
      return { success: false, error: "Staff account not found." };
    }

    await db
      .update(users)
      .set({ is_active: !currentActive })
      .where(eq(users.id, staffId));

    await recordAuditLog({
      tenantId: tenant.id,
      actorUserId: user.id,
      actorEmail: user.email,
      action: "staff.status_toggle",
      target: staff.email,
      details: `is_active=${!currentActive}`,
    });

    revalidatePath("/dashboard/settings");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update staff status.",
    };
  }
}

export async function runManualCloudBackup() {
  try {
    const { tenant, user, db } = await requireTenantAdmin();

    const [tenantMembers, tenantLogs] = await Promise.all([
      db.select().from(members).where(eq(members.tenant_id, tenant.id)),
      db
        .select()
        .from(attendance_logs)
        .where(eq(attendance_logs.tenant_id, tenant.id))
        .orderBy(desc(attendance_logs.scanned_at)),
    ]);

    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        tenant: { id: tenant.id, name: tenant.name },
        membersCount: tenantMembers.length,
        logsCount: tenantLogs.length,
        members: tenantMembers,
        attendance_logs: tenantLogs,
      },
      null,
      2
    );

    const key = `backups/${tenant.id}/${new Date().toISOString().split("T")[0]}_${Date.now()}.json`;
    await uploadObject(key, payload, "application/json");
    const downloadUrl = await getPresignedDownloadUrl(key, 600);

    await recordAuditLog({
      tenantId: tenant.id,
      actorUserId: user.id,
      actorEmail: user.email,
      action: "backup.manual",
      target: key,
      details: `members=${tenantMembers.length}, logs=${tenantLogs.length}`,
    });

    revalidatePath("/dashboard/settings");
    return { success: true, key, downloadUrl };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Cloud backup failed.",
    };
  }
}

export async function sendTestAlertEmail() {
  try {
    const { tenant, user } = await requireTenantAdmin();
    const smtp = { user: tenant.smtp_email, pass: tenant.smtp_app_password };

    if (!isMailerConfigured(smtp)) {
      return {
        success: false,
        error: "Email is not configured. Click 'Configure Email' to add your Gmail & App Password.",
      };
    }

    await sendEmail({
      to: user.email,
      subject: `[${tenant.name}] Test Email Alert — AttendanceTracker`,
      text: `Hello,\n\nYour automated Gmail SMTP alerts for ${tenant.name} are working properly.\n\n— AttendanceTracker`,
      smtp,
    });

    await recordAuditLog({
      tenantId: tenant.id,
      actorUserId: user.id,
      actorEmail: user.email,
      action: "alerts.test_email_sent",
      target: user.email,
    });

    revalidatePath("/dashboard/settings");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to send test email.",
    };
  }
}

export async function saveTenantSmtpConfig(
  smtpEmail: string,
  smtpAppPassword: string
) {
  try {
    const { tenant, user, db } = await requireTenantAdmin();
    const cleanEmail = smtpEmail?.trim();
    const cleanPass = smtpAppPassword?.replace(/\s+/g, "").trim();

    if (!cleanEmail || !cleanPass) {
      return {
        success: false,
        error: "Both Gmail Address and 16-character App Password are required.",
      };
    }

    await db
      .update(tenants)
      .set({
        smtp_email: cleanEmail,
        smtp_app_password: cleanPass,
      })
      .where(eq(tenants.id, tenant.id));

    await recordAuditLog({
      tenantId: tenant.id,
      actorUserId: user.id,
      actorEmail: user.email,
      action: "alerts.smtp_configured",
      target: cleanEmail,
    });

    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save email config.",
    };
  }
}

export async function clearTenantSmtpConfig() {
  try {
    const { tenant, user, db } = await requireTenantAdmin();

    await db
      .update(tenants)
      .set({
        smtp_email: null,
        smtp_app_password: null,
      })
      .where(eq(tenants.id, tenant.id));

    await recordAuditLog({
      tenantId: tenant.id,
      actorUserId: user.id,
      actorEmail: user.email,
      action: "alerts.smtp_removed",
      target: tenant.name,
    });

    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to remove email config.",
    };
  }
}

export async function toggleStudentExpiryAlerts(enabled: boolean) {
  try {
    const { tenant, user, db } = await requireTenantAdmin();

    await db
      .update(tenants)
      .set({ notify_members_before_expiry: enabled })
      .where(eq(tenants.id, tenant.id));

    await recordAuditLog({
      tenantId: tenant.id,
      actorUserId: user.id,
      actorEmail: user.email,
      action: "alerts.student_auto_notify_toggle",
      target: tenant.name,
      details: `notify_members_before_expiry=${enabled}`,
    });

    revalidatePath("/dashboard/settings");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update alert setting.",
    };
  }
}
