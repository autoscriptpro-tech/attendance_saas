import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { tenants } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { isSuperAdminEmail } from "@/lib/auth-config";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role === "super_admin" || isSuperAdminEmail(user.email)) {
    redirect("/super-admin");
  }

  const db = getDb();
  const [tenant] = await db
    .select({ valid_until: tenants.valid_until })
    .from(tenants)
    .where(eq(tenants.admin_user_id, user.id))
    .limit(1);

  if (!tenant) {
    redirect("/login?error=no_tenant_assigned");
  }

  const isExpired = new Date(tenant.valid_until).getTime() < Date.now();
  if (isExpired) {
    redirect("/expired");
  }

  redirect("/dashboard");
}
