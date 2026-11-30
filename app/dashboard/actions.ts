"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { members } from "@/db/schema";
import { getTenantContext } from "@/lib/tenant-auth";
import { recordAuditLog } from "@/lib/audit";
import { isMailerConfigured, sendEmail } from "@/lib/mailer";
import { formatDateOnly, getDaysRemaining } from "@/lib/utils";

async function getAdminTenant() {
  const ctx = await getTenantContext();
  if (!ctx) {
    throw new Error("Unauthorized");
  }
  if (ctx.isStaff) {
    throw new Error("Forbidden: Staff accounts cannot modify members.");
  }
  if (new Date(ctx.tenant.valid_until).getTime() < Date.now()) {
    throw new Error("Subscription expired. Please renew to make changes.");
  }
  return { tenant: ctx.tenant, user: ctx.user, db: getDb() };
}

export async function createMember(formData: FormData) {
  try {
    const { tenant, db } = await getAdminTenant();

    const regNo = (formData.get("reg_no") as string)?.trim();
    const fullName = (formData.get("full_name") as string)?.trim();
    const email = (formData.get("email") as string)?.trim().toLowerCase() || null;
    const phone = (formData.get("phone") as string)?.trim() || null;
    const photoUrl = (formData.get("photo_url") as string)?.trim() || null;
    const membershipValidUntilStr = (
      formData.get("membership_valid_until") as string
    )?.trim();
    const isActive = formData.get("is_active") === "true";

    if (!regNo || !fullName) {
      return {
        success: false,
        error: "Registration Number and Full Name are required.",
      };
    }

    const [existing] = await db
      .select({ id: members.id })
      .from(members)
      .where(and(eq(members.tenant_id, tenant.id), eq(members.reg_no, regNo)))
      .limit(1);

    if (existing) {
      return {
        success: false,
        error: `A member with Registration No "${regNo}" already exists in your organization.`,
      };
    }

    const membershipValidUntil = membershipValidUntilStr
      ? new Date(membershipValidUntilStr).toISOString()
      : null;

    await db.insert(members).values({
      tenant_id: tenant.id,
      reg_no: regNo,
      full_name: fullName,
      email,
      phone,
      photo_url: photoUrl,
      is_active: isActive,
      membership_valid_until: membershipValidUntil,
      pass_token: crypto.randomUUID(),
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to create member";
    return { success: false, error: message };
  }
}

export async function updateMember(memberId: string, formData: FormData) {
  try {
    const { tenant, db } = await getAdminTenant();

    const regNo = (formData.get("reg_no") as string)?.trim();
    const fullName = (formData.get("full_name") as string)?.trim();
    const email = (formData.get("email") as string)?.trim().toLowerCase() || null;
    const phone = (formData.get("phone") as string)?.trim() || null;
    const photoUrl = (formData.get("photo_url") as string)?.trim() || null;
    const membershipValidUntilStr = (
      formData.get("membership_valid_until") as string
    )?.trim();
    const isActive = formData.get("is_active") === "true";

    if (!regNo || !fullName) {
      return {
        success: false,
        error: "Registration Number and Full Name are required.",
      };
    }

    const [existing] = await db
      .select({ id: members.id })
      .from(members)
      .where(
        and(
          eq(members.tenant_id, tenant.id),
          eq(members.reg_no, regNo),
          ne(members.id, memberId)
        )
      )
      .limit(1);

    if (existing) {
      return {
        success: false,
        error: `Registration No "${regNo}" is already used by another member.`,
      };
    }

    const membershipValidUntil = membershipValidUntilStr
      ? new Date(membershipValidUntilStr).toISOString()
      : null;

    await db
      .update(members)
      .set({
        reg_no: regNo,
        full_name: fullName,
        email,
        phone,
        photo_url: photoUrl,
        is_active: isActive,
        membership_valid_until: membershipValidUntil,
      })
      .where(and(eq(members.id, memberId), eq(members.tenant_id, tenant.id)));

    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to update member";
    return { success: false, error: message };
  }
}

export async function deleteMember(memberId: string) {
  try {
    const { tenant, db } = await getAdminTenant();

    await db
      .delete(members)
      .where(and(eq(members.id, memberId), eq(members.tenant_id, tenant.id)));

    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to delete member";
    return { success: false, error: message };
  }
}

export async function toggleMemberStatus(
  memberId: string,
  currentStatus: boolean
) {
  try {
    const { tenant, db } = await getAdminTenant();

    await db
      .update(members)
      .set({ is_active: !currentStatus })
      .where(and(eq(members.id, memberId), eq(members.tenant_id, tenant.id)));

    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to toggle status";
    return { success: false, error: message };
  }
}

export interface CsvImportRow {
  reg_no: string;
  full_name: string;
  email?: string;
  phone?: string;
  membership_valid_until?: string;
  is_active?: boolean;
}

export async function bulkImportMembers(rows: CsvImportRow[]) {
  try {
    const { tenant, user, db } = await getAdminTenant();

    if (!Array.isArray(rows) || rows.length === 0) {
      return { success: false, error: "No valid rows found in CSV." };
    }

    const existingRows = await db
      .select({ reg_no: members.reg_no })
      .from(members)
      .where(eq(members.tenant_id, tenant.id));

    const existingSet = new Set(
      existingRows.map((r) => r.reg_no.trim().toLowerCase())
    );

    const toInsert: {
      tenant_id: string;
      reg_no: string;
      full_name: string;
      email: string | null;
      phone: string | null;
      is_active: boolean;
      membership_valid_until: string | null;
      pass_token: string;
    }[] = [];

    let skipped = 0;

    for (const row of rows) {
      const regNo = row.reg_no?.trim();
      const fullName = row.full_name?.trim();
      if (!regNo || !fullName) {
        skipped++;
        continue;
      }

      const key = regNo.toLowerCase();
      if (existingSet.has(key)) {
        skipped++;
        continue;
      }

      existingSet.add(key);

      let validUntilIso: string | null = null;
      if (row.membership_valid_until?.trim()) {
        const d = new Date(row.membership_valid_until.trim());
        if (!Number.isNaN(d.getTime())) {
          validUntilIso = d.toISOString();
        }
      }

      toInsert.push({
        tenant_id: tenant.id,
        reg_no: regNo,
        full_name: fullName,
        email: row.email?.trim().toLowerCase() || null,
        phone: row.phone?.trim() || null,
        is_active: row.is_active !== false,
        membership_valid_until: validUntilIso,
        pass_token: crypto.randomUUID(),
      });
    }

    if (toInsert.length > 0) {
      await db.insert(members).values(toInsert);
    }

    await recordAuditLog({
      tenantId: tenant.id,
      actorUserId: user.id,
      actorEmail: user.email,
      action: "member.bulk_import",
      target: `${toInsert.length} imported`,
      details: `skipped=${skipped}, total=${rows.length}`,
    });

    revalidatePath("/dashboard");
    return {
      success: true,
      imported: toInsert.length,
      skipped,
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Bulk import failed";
    return { success: false, error: message };
  }
}

export async function sendExpiryDigestEmail() {
  try {
    const { tenant, user, db } = await getAdminTenant();
    const smtp = { user: tenant.smtp_email, pass: tenant.smtp_app_password };

    if (!isMailerConfigured(smtp)) {
      return {
        success: false,
        error: "Email is not configured. Go to Settings → Configure Email.",
      };
    }

    const allMembers = await db
      .select()
      .from(members)
      .where(eq(members.tenant_id, tenant.id));

    const expiring = allMembers.filter((m) => {
      if (!m.is_active || !m.membership_valid_until) return false;
      return getDaysRemaining(m.membership_valid_until) <= 7;
    });

    if (expiring.length === 0) {
      return { success: false, error: "No members expiring within 7 days." };
    }

    const lines = expiring.map((m) => {
      const days = getDaysRemaining(m.membership_valid_until!);
      const status =
        days <= 0
          ? `EXPIRED on ${formatDateOnly(m.membership_valid_until)}`
          : `expires in ${days} day(s) (${formatDateOnly(m.membership_valid_until)})`;
      return `• ${m.full_name} (${m.reg_no}) — ${status}${m.phone ? ` | Phone: ${m.phone}` : ""}`;
    });

    await sendEmail({
      to: user.email,
      subject: `[${tenant.name}] ${expiring.length} Member(s) Expiring / Expired`,
      text: `Hello,\n\nHere are the active members in ${tenant.name} whose memberships are expired or expiring within 7 days:\n\n${lines.join("\n")}\n\n— AttendanceTracker`,
      smtp,
    });

    await recordAuditLog({
      tenantId: tenant.id,
      actorUserId: user.id,
      actorEmail: user.email,
      action: "alerts.expiry_digest_sent",
      target: user.email,
      details: `members_count=${expiring.length}`,
    });

    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to send email.",
    };
  }
}

export async function sendStudentExpiryEmails() {
  try {
    const { tenant, user, db } = await getAdminTenant();
    const smtp = { user: tenant.smtp_email, pass: tenant.smtp_app_password };

    if (!isMailerConfigured(smtp)) {
      return {
        success: false,
        error: "Email is not configured. Go to Settings → Configure Email.",
      };
    }

    const allMembers = await db
      .select()
      .from(members)
      .where(eq(members.tenant_id, tenant.id));

    const targets = allMembers.filter((m) => {
      if (!m.is_active || !m.membership_valid_until || !m.email) return false;
      const d = getDaysRemaining(m.membership_valid_until);
      return d <= 3;
    });

    if (targets.length === 0) {
      return {
        success: false,
        error: "No expiring students (≤3 days) have an email address saved.",
      };
    }

    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL || "https://attedancesaas.vercel.app"
    ).replace(/\/+$/, "");

    let sentCount = 0;
    for (const m of targets) {
      const days = getDaysRemaining(m.membership_valid_until!);
      const passLink = m.pass_token ? `${appUrl}/pass/${m.pass_token}` : "";
      const expiryText =
        days <= 0
          ? `expired on ${formatDateOnly(m.membership_valid_until)}`
          : `expires in ${days} day(s) on ${formatDateOnly(m.membership_valid_until)}`;

      await sendEmail({
        to: m.email!,
        subject: `[${tenant.name}] Membership Renewal Reminder`,
        text: `Hi ${m.full_name},\n\nYour ${tenant.name} membership (${m.reg_no}) ${expiryText}.\nPlease renew to continue uninterrupted attendance check-ins.${
          passLink ? `\n\nDigital Pass: ${passLink}` : ""
        }\n\n— ${tenant.name}`,
        smtp,
      });
      sentCount++;
    }

    await recordAuditLog({
      tenantId: tenant.id,
      actorUserId: user.id,
      actorEmail: user.email,
      action: "alerts.student_expiry_emails_sent",
      target: `${sentCount} student(s)`,
    });

    return { success: true, sentCount };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to send student emails.",
    };
  }
}
