import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { tenants, users } from "@/db/schema";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import type { Tenant } from "@/types/database.types";

export interface TenantContext {
  user: SessionUser;
  tenant: Tenant;
  isStaff: boolean;
}

export async function getTenantContext(): Promise<TenantContext | null> {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const isStaff = user.role === "tenant_staff";

  if (isStaff) {
    const [dbUser] = await db
      .select({
        tenant_id: users.tenant_id,
        is_active: users.is_active,
      })
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1);

    if (!dbUser || !dbUser.is_active || !dbUser.tenant_id) {
      return null;
    }

    const [tenant] = await db
      .select()
      .from(tenants)
      .where(eq(tenants.id, dbUser.tenant_id))
      .limit(1);

    if (!tenant) return null;
    return { user, tenant, isStaff: true };
  }

  const [tenant] = await db
    .select()
    .from(tenants)
    .where(eq(tenants.admin_user_id, user.id))
    .limit(1);

  if (!tenant) return null;
  return { user, tenant, isStaff: false };
}
