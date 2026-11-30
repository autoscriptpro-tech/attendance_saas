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
    let tenantId = user.tenant_id;
    if (!tenantId) {
      const [dbUser] = await db
        .select({ tenant_id: users.tenant_id })
        .from(users)
        .where(eq(users.id, user.id))
        .limit(1);
      tenantId = dbUser?.tenant_id || null;
    }

    if (!tenantId) return null;

    const [tenant] = await db
      .select()
      .from(tenants)
      .where(eq(tenants.id, tenantId))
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
