"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { attendance_logs, members, tenants } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { ScanStatus, Member } from "@/types/database.types";
import { isDateExpired, formatDateOnly } from "@/lib/utils";

export type AttendanceResult = {
  success: boolean;
  status: ScanStatus | "not_found" | "error";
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
    const user = await getSessionUser();
    if (!user) {
      return {
        success: false,
        status: "error",
        message: "User is not authenticated.",
      };
    }

    const db = getDb();

    // 1. Get current user's tenant
    const [tenant] = await db
      .select({ id: tenants.id, valid_until: tenants.valid_until })
      .from(tenants)
      .where(eq(tenants.admin_user_id, user.id))
      .limit(1);

    if (!tenant) {
      return {
        success: false,
        status: "error",
        message: "No tenant organization assigned.",
      };
    }

    if (new Date(tenant.valid_until).getTime() < Date.now()) {
      return {
        success: false,
        status: "error",
        message: "Organization subscription is expired. Please renew access.",
      };
    }

    // 2. Query member with exact case-insensitive reg_no match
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

    // Case 1: Member NOT FOUND
    if (!member) {
      return {
        success: false,
        status: "not_found",
        message: `Member not found with Registration No "${regNo}".`,
      };
    }

    const nowIso = new Date().toISOString();

    // Case 2: Member is INACTIVE
    if (!member.is_active) {
      await db.insert(attendance_logs).values({
        tenant_id: tenant.id,
        member_id: member.id,
        scan_status: "inactive",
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

    // Case 3: Membership EXPIRED
    if (
      member.membership_valid_until &&
      isDateExpired(member.membership_valid_until)
    ) {
      await db.insert(attendance_logs).values({
        tenant_id: tenant.id,
        member_id: member.id,
        scan_status: "expired_member",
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

    // Case 4: SUCCESS
    await db.insert(attendance_logs).values({
      tenant_id: tenant.id,
      member_id: member.id,
      scan_status: "success",
    });

    revalidatePath("/dashboard/scanner");
    revalidatePath("/dashboard/logs");

    return {
      success: true,
      status: "success",
      member,
      scannedAt: nowIso,
      message: `Attendance marked successfully for ${member.full_name} (${member.reg_no})!`,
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
