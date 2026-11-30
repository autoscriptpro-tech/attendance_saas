"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { tenants, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { isSuperAdminEmail } from "@/lib/auth-config";
import { recordAuditLog } from "@/lib/audit";

async function verifySuperAdmin() {
  const user = await getSessionUser();
  if (!user || (user.role !== "super_admin" && !isSuperAdminEmail(user.email))) {
    throw new Error("Unauthorized: Super Admin access required.");
  }
  return user;
}

function parseLicenseEndDate(rawDate: string): Date | null {
  const trimmed = rawDate?.trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = new Date(`${trimmed}T23:59:59.000Z`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function createTenant(formData: FormData) {
  try {
    const admin = await verifySuperAdmin();

    const name = (formData.get("name") as string)?.trim();
    const email = (formData.get("email") as string)?.trim().toLowerCase();
    const password = (formData.get("password") as string)?.trim();
    const customDateStr = (formData.get("valid_until") as string)?.trim();
    const daysStr = (formData.get("days") as string)?.trim();
    const enableCheckout = formData.get("enable_checkout") === "true";

    if (!name || !email || !password) {
      return {
        success: false,
        error: "Please provide Tenant Name, Admin Email, and Password.",
      };
    }

    if (password.length < 6) {
      return {
        success: false,
        error: "Password must be at least 6 characters long.",
      };
    }

    let validUntilDate: Date;
    if (customDateStr) {
      const parsed = parseLicenseEndDate(customDateStr);
      if (!parsed) {
        return { success: false, error: "Invalid custom license date." };
      }
      validUntilDate = parsed;
    } else {
      const initialDays = daysStr ? parseInt(daysStr, 10) : 30;
      if (Number.isNaN(initialDays) || initialDays < 1) {
        return { success: false, error: "Subscription days must be at least 1." };
      }
      validUntilDate = new Date();
      validUntilDate.setDate(validUntilDate.getDate() + initialDays);
    }

    const db = getDb();

    const [existingUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existingUser) {
      return {
        success: false,
        error: `A user with email "${email}" already exists.`,
      };
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [createdUser] = await db
      .insert(users)
      .values({
        email,
        password_hash: passwordHash,
        role: "tenant_admin",
      })
      .returning({ id: users.id });

    if (!createdUser) {
      return { success: false, error: "Failed to create admin user." };
    }

    let createdTenantId: string | null = null;
    try {
      const [inserted] = await db
        .insert(tenants)
        .values({
          name,
          admin_user_id: createdUser.id,
          valid_until: validUntilDate.toISOString(),
          enable_checkout: enableCheckout,
        })
        .returning({ id: tenants.id });
      createdTenantId = inserted?.id || null;
    } catch (tenantError: unknown) {
      await db.delete(users).where(eq(users.id, createdUser.id));
      const msg =
        tenantError instanceof Error ? tenantError.message : "Unknown error";
      return {
        success: false,
        error: `Failed to insert tenant record: ${msg}`,
      };
    }

    await recordAuditLog({
      tenantId: createdTenantId,
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "tenant.create",
      target: name,
      details: `admin=${email}, valid_until=${validUntilDate.toISOString()}, checkout=${enableCheckout}`,
    });

    revalidatePath("/super-admin");
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error occurred";
    return { success: false, error: message };
  }
}

export async function extendTenantValidity(
  tenantId: string,
  additionalDays: number = 30
) {
  try {
    const admin = await verifySuperAdmin();

    const db = getDb();
    const [tenant] = await db
      .select({ name: tenants.name, valid_until: tenants.valid_until })
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1);

    if (!tenant) {
      return { success: false, error: "Tenant not found." };
    }

    const currentValidUntil = new Date(tenant.valid_until).getTime();
    const now = Date.now();
    const baseTime = currentValidUntil < now ? now : currentValidUntil;
    const newValidUntil = new Date(
      baseTime + additionalDays * 24 * 60 * 60 * 1000
    );

    await db
      .update(tenants)
      .set({ valid_until: newValidUntil.toISOString() })
      .where(eq(tenants.id, tenantId));

    await recordAuditLog({
      tenantId,
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "tenant.license_extend",
      target: tenant.name,
      details: `+${additionalDays} days -> ${newValidUntil.toISOString()}`,
    });

    revalidatePath("/super-admin");
    return { success: true, newValidUntil: newValidUntil.toISOString() };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error occurred";
    return { success: false, error: message };
  }
}

export async function setTenantLicenseDate(
  tenantId: string,
  validUntilDateStr: string
) {
  try {
    const admin = await verifySuperAdmin();

    const parsed = parseLicenseEndDate(validUntilDateStr);
    if (!parsed) {
      return { success: false, error: "Please provide a valid license date." };
    }

    const db = getDb();
    const [tenant] = await db
      .select({ id: tenants.id, name: tenants.name })
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1);

    if (!tenant) {
      return { success: false, error: "Tenant not found." };
    }

    const iso = parsed.toISOString();
    await db
      .update(tenants)
      .set({ valid_until: iso })
      .where(eq(tenants.id, tenantId));

    await recordAuditLog({
      tenantId,
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "tenant.license_set_date",
      target: tenant.name,
      details: `valid_until=${iso}`,
    });

    revalidatePath("/super-admin");
    return { success: true, newValidUntil: iso };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error occurred";
    return { success: false, error: message };
  }
}

export async function toggleTenantCheckout(
  tenantId: string,
  enableCheckout: boolean
) {
  try {
    const admin = await verifySuperAdmin();
    const db = getDb();

    const [tenant] = await db
      .select({ id: tenants.id, name: tenants.name })
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1);

    if (!tenant) {
      return { success: false, error: "Tenant not found." };
    }

    await db
      .update(tenants)
      .set({ enable_checkout: enableCheckout })
      .where(eq(tenants.id, tenantId));

    await recordAuditLog({
      tenantId,
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "tenant.checkout_toggle",
      target: tenant.name,
      details: `enable_checkout=${enableCheckout}`,
    });

    revalidatePath("/super-admin");
    revalidatePath("/dashboard/scanner");
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error occurred";
    return { success: false, error: message };
  }
}

export async function revokeTenantLicense(tenantId: string) {
  try {
    const admin = await verifySuperAdmin();

    const db = getDb();
    const [tenant] = await db
      .select({ name: tenants.name })
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1);

    const expiredIso = new Date(Date.now() - 60_000).toISOString();

    await db
      .update(tenants)
      .set({ valid_until: expiredIso })
      .where(eq(tenants.id, tenantId));

    await recordAuditLog({
      tenantId,
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "tenant.license_revoke",
      target: tenant?.name || tenantId,
      details: "Expired immediately",
    });

    revalidatePath("/super-admin");
    return { success: true, newValidUntil: expiredIso };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error occurred";
    return { success: false, error: message };
  }
}

export async function deleteTenant(tenantId: string) {
  try {
    const admin = await verifySuperAdmin();

    const db = getDb();
    const [tenant] = await db
      .select({
        id: tenants.id,
        name: tenants.name,
        admin_user_id: tenants.admin_user_id,
      })
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1);

    if (!tenant) {
      return { success: false, error: "Tenant not found." };
    }

    await db.delete(tenants).where(eq(tenants.id, tenantId));

    if (tenant.admin_user_id) {
      await db.delete(users).where(eq(users.id, tenant.admin_user_id));
    }

    await recordAuditLog({
      tenantId: null,
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "tenant.delete",
      target: tenant.name,
      details: `deleted tenant_id=${tenantId}`,
    });

    revalidatePath("/super-admin");
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error occurred";
    return { success: false, error: message };
  }
}

export async function resetTenantAdminPassword(
  tenantId: string,
  newPassword: string
) {
  try {
    const admin = await verifySuperAdmin();
    const trimmed = newPassword?.trim();
    if (!trimmed || trimmed.length < 6) {
      return {
        success: false,
        error: "Password must be at least 6 characters long.",
      };
    }

    const db = getDb();
    const [tenant] = await db
      .select({
        id: tenants.id,
        name: tenants.name,
        admin_user_id: tenants.admin_user_id,
      })
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1);

    if (!tenant || !tenant.admin_user_id) {
      return { success: false, error: "Tenant admin user not found." };
    }

    const passwordHash = await bcrypt.hash(trimmed, 12);
    await db
      .update(users)
      .set({ password_hash: passwordHash })
      .where(eq(users.id, tenant.admin_user_id));

    await recordAuditLog({
      tenantId,
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "tenant.password_reset",
      target: tenant.name,
    });

    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error occurred";
    return { success: false, error: message };
  }
}
