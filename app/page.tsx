import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { isSuperAdminEmail } from "@/lib/auth-config";
import { getTenantContext } from "@/lib/tenant-auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role === "super_admin" || isSuperAdminEmail(user.email)) {
    redirect("/super-admin");
  }

  const ctx = await getTenantContext();
  if (!ctx) {
    redirect("/login?error=no_tenant_assigned");
  }

  const isExpired = new Date(ctx.tenant.valid_until).getTime() < Date.now();
  if (isExpired) {
    redirect("/expired");
  }

  redirect(ctx.isStaff ? "/dashboard/scanner" : "/dashboard");
}
