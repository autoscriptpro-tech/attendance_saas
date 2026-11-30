"use server";

import { revalidatePath } from "next/cache";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { attendance_logs, members } from "@/db/schema";
import { getTenantContext } from "@/lib/tenant-auth";
import { ScanStatus, ScanType, Member } from "@/types/database.types";
import { isDateExpired, formatDateOnly } from "@/lib/utils";

export type AttendanceResult = {
  success: boolean;
  status: ScanStatus | "not_found" | "error";
  scanType?: ScanType;
  message: string;
  member?: Member | null;
  scannedAt?: string;
};

export async function recordAttendance(
  rawRegNo: string
): Promise<AttendanceResult> {
  const regNo = rawRegNo?.trim();

  if (!regNo) {
    return {
      success: false,
      status: "error",
      message: "Registration Number cannot be empty.",
    };
  }

  try {
    const ctx = await getTenantContext();
    if (!ctx) {
      return {
        success: false,
        status: "error",
        message: "No tenant organization assigned.",
      };
    }

    const { tenant } = ctx;
    const db = getDb();

    if (new Date(tenant.valid_until).getTime() < Date.now()) {
      return {
        success: false,
        status: "error",
        message: "Organization subscription is expired. Please renew access.",
      };
    }

    const [member] = await db
      .select()
      .from(members)
      .where(
        and(
          eq(members.tenant_id, tenant.id),
          sql`lower(${members.reg_no}) = lower(${regNo})`
        )
      )
      .limit(1);

    if (!member) {
      return {
        success: false,
        status: "not_found",
        message: `Member not found with Registration No "${regNo}".`,
      };
    }

    const nowIso = new Date().toISOString();

    if (!member.is_active) {
      await db.insert(attendance_logs).values({
        tenant_id: tenant.id,
        member_id: member.id,
        scan_status: "inactive",
        scan_type: "in",
        scanned_by_user_id: ctx.user.id,
        scanned_by_email: ctx.user.email,
      });

      revalidatePath("/dashboard/scanner");
      revalidatePath("/dashboard/logs");

      return {
        success: false,
        status: "inactive",
        member,
        scannedAt: nowIso,
        message: `Member account is INACTIVE: ${member.full_name} (${member.reg_no}).`,
      };
    }

    if (
      member.membership_valid_until &&
      isDateExpired(member.membership_valid_until)
    ) {
      await db.insert(attendance_logs).values({
        tenant_id: tenant.id,
        member_id: member.id,
        scan_status: "expired_member",
        scan_type: "in",
        scanned_by_user_id: ctx.user.id,
        scanned_by_email: ctx.user.email,
      });

      revalidatePath("/dashboard/scanner");
      revalidatePath("/dashboard/logs");

      return {
        success: false,
        status: "expired_member",
        member,
        scannedAt: nowIso,
        message: `Membership EXPIRED on ${formatDateOnly(
          member.membership_valid_until
        )}: ${member.full_name} (${member.reg_no}).`,
      };
    }

    // Determine Check-In vs Check-Out if tenant has enable_checkout turned on
    let scanType: ScanType = "in";
    if (tenant.enable_checkout) {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const [lastScanToday] = await db
        .select({ scan_type: attendance_logs.scan_type })
        .from(attendance_logs)
        .where(
          and(
            eq(attendance_logs.tenant_id, tenant.id),
            eq(attendance_logs.member_id, member.id),
            eq(attendance_logs.scan_status, "success"),
            gte(attendance_logs.scanned_at, todayStart.toISOString())
          )
        )
        .orderBy(desc(attendance_logs.scanned_at))
        .limit(1);

      scanType = lastScanToday?.scan_type === "in" ? "out" : "in";
    }

    await db.insert(attendance_logs).values({
      tenant_id: tenant.id,
      member_id: member.id,
      scan_status: "success",
      scan_type: scanType,
      scanned_by_user_id: ctx.user.id,
      scanned_by_email: ctx.user.email,
    });

    revalidatePath("/dashboard/scanner");
    revalidatePath("/dashboard/logs");

    const actionLabel = tenant.enable_checkout
      ? scanType === "out"
        ? "Checked OUT"
        : "Checked IN"
      : "Attendance marked";

    return {
      success: true,
      status: "success",
      scanType,
      member,
      scannedAt: nowIso,
      message: `${actionLabel} successfully for ${member.full_name} (${member.reg_no})!`,
    };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Internal server error";
    return {
      success: false,
      status: "error",
      message,
    };
  }
}
