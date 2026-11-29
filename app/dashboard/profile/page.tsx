import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { members as membersTable, tenants } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import ProfileLookupClient from "@/components/ProfileLookupClient";
import { Member } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams?: { id?: string };
}) {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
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
    redirect("/login?error=no_tenant_assigned");
  }

  const members: Member[] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.tenant_id, tenant.id))
    .orderBy(asc(membersTable.full_name))
    .limit(50);

  return (
    <ProfileLookupClient
      tenantName={tenant.name}
      initialMembers={members}
      initialSelectedId={searchParams?.id}
    />
  );
}
