"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { tenants, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { isSuperAdminEmail } from "@/lib/auth-config";

async function verifySuperAdmin() {
  const user = await getSessionUser();
  if (!user || (user.role !== "super_admin" && !isSuperAdminEmail(user.email))) {
    throw new Error("Unauthorized: Super Admin access required.");
  }
  return user;
}

export async function createTenant(formData: FormData) {
  try {
    await verifySuperAdmin();

    const name = (formData.get("name") as string)?.trim();
    const email = (formData.get("email") as string)?.trim().toLowerCase();
    const password = (formData.get("password") as string)?.trim();
    const daysStr = formData.get("days") as string;
    const initialDays = daysStr ? parseInt(daysStr, 10) : 30;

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

    const db = getDb();

    // Check if email already exists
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

    const validUntilDate = new Date();
    validUntilDate.setDate(validUntilDate.getDate() + initialDays);

    try {
      await db.insert(tenants).values({
        name,
        admin_user_id: createdUser.id,
        valid_until: validUntilDate.toISOString(),
      });
    } catch (tenantError: unknown) {
      // Rollback user creation if tenant insert fails
      await db.delete(users).where(eq(users.id, createdUser.id));
      const msg =
        tenantError instanceof Error ? tenantError.message : "Unknown error";
      return {
        success: false,
        error: `Failed to insert tenant record: ${msg}`,
      };
    }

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
    await verifySuperAdmin();

    const db = getDb();
    const [tenant] = await db
      .select({ valid_until: tenants.valid_until })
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

    revalidatePath("/super-admin");
    return { success: true, newValidUntil: newValidUntil.toISOString() };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error occurred";
    return { success: false, error: message };
  }
}
