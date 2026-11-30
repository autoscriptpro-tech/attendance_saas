"use server";

import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { attendance_logs, members } from "@/db/schema";
import { getTenantContext } from "@/lib/tenant-auth";
import { Member, AttendanceLog } from "@/types/database.types";

export type ProfileAnalytics = {
  member: Member;
  totalPossibleDays: number;
  daysPresent: number;
  sundaysAndHolidays: number;
  workingDays: number;
  totalLeave: number;
  attendanceRate: number;
  recentLogs: AttendanceLog[];
};

export async function getMemberProfileSummary(
  identifier: string
): Promise<{ success: boolean; data?: ProfileAnalytics; error?: string }> {
  try {
    const trimmed = identifier?.trim();
    if (!trimmed) {
      return {
        success: false,
        error: "Please provide a Registration Number or ID.",
      };
    }

    const ctx = await getTenantContext();
    if (!ctx) {
      return { success: false, error: "Unauthorized" };
    }

    const { tenant } = ctx;
    const db = getDb();

    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        trimmed
      );

    const [member] = await db
      .select()
      .from(members)
      .where(
        and(
          eq(members.tenant_id, tenant.id),
          isUuid
            ? eq(members.id, trimmed)
            : sql`lower(${members.reg_no}) = lower(${trimmed})`
        )
      )
      .limit(1);

    if (!member) {
      return {
        success: false,
        error: `No member found with Registration No "${trimmed}".`,
      };
    }

    const rawLogs = await db
      .select()
      .from(attendance_logs)
      .where(
        and(
          eq(attendance_logs.tenant_id, tenant.id),
          eq(attendance_logs.member_id, member.id)
        )
      )
      .orderBy(desc(attendance_logs.scanned_at));

    const logs: AttendanceLog[] = rawLogs.map((l) => ({
      ...l,
      members: {
        full_name: member.full_name,
        reg_no: member.reg_no,
        phone: member.phone,
      },
    }));

    // Compute metrics using tenant's custom working_days & holidays
    const workingDaysSet = new Set(tenant.working_days || [1, 2, 3, 4, 5, 6]);
    const holidaysSet = new Set(tenant.holidays || []);

    const joinDate = new Date(member.created_at);
    const today = new Date();

    const start = new Date(
      joinDate.getFullYear(),
      joinDate.getMonth(),
      joinDate.getDate()
    );
    const end = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );

    const diffMs = Math.max(0, end.getTime() - start.getTime());
    const totalPossibleDays = Math.max(
      1,
      Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1
    );

    let nonWorkingDays = 0;
    const cursor = new Date(start);
    while (cursor <= end) {
      const isoDate = `${cursor.getFullYear()}-${String(
        cursor.getMonth() + 1
      ).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
      if (!workingDaysSet.has(cursor.getDay()) || holidaysSet.has(isoDate)) {
        nonWorkingDays++;
      }
      cursor.setDate(cursor.getDate() + 1);
    }

    const workingDays = Math.max(1, totalPossibleDays - nonWorkingDays);

    const presentDaysSet = new Set(
      logs
        .filter((l) => l.scan_status === "success")
        .map((l) => new Date(l.scanned_at).toISOString().split("T")[0])
    );
    const daysPresent = presentDaysSet.size;

    const totalLeave = Math.max(0, workingDays - daysPresent);
    const rawRate = (daysPresent / workingDays) * 100;
    const attendanceRate = Math.min(100, Math.round(rawRate * 10) / 10);

    return {
      success: true,
      data: {
        member,
        totalPossibleDays,
        daysPresent,
        sundaysAndHolidays: nonWorkingDays,
        workingDays,
        totalLeave,
        attendanceRate,
        recentLogs: logs.slice(0, 30),
      },
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Error loading profile";
    return { success: false, error: message };
  }
}
