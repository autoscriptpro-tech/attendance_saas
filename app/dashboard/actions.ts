"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { members, tenants } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

async function getTenantForCurrentUser() {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("Unauthorized");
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
    throw new Error("No tenant found for current user.");
  }

  if (new Date(tenant.valid_until).getTime() < Date.now()) {
    throw new Error("Subscription expired. Please renew to make changes.");
  }

  return { tenant, db };
}

export async function createMember(formData: FormData) {
  try {
    const { tenant, db } = await getTenantForCurrentUser();

    const regNo = (formData.get("reg_no") as string)?.trim();
    const fullName = (formData.get("full_name") as string)?.trim();
    const phone = (formData.get("phone") as string)?.trim() || null;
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
      phone,
      is_active: isActive,
      membership_valid_until: membershipValidUntil,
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
    const { tenant, db } = await getTenantForCurrentUser();

    const regNo = (formData.get("reg_no") as string)?.trim();
    const fullName = (formData.get("full_name") as string)?.trim();
    const phone = (formData.get("phone") as string)?.trim() || null;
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
        phone,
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
    const { tenant, db } = await getTenantForCurrentUser();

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
    const { tenant, db } = await getTenantForCurrentUser();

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
