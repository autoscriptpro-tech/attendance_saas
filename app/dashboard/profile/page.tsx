import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { members as membersTable } from "@/db/schema";
import { getTenantContext } from "@/lib/tenant-auth";
import ProfileLookupClient from "@/components/ProfileLookupClient";
import { Member } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams?: { id?: string };
}) {
  const ctx = await getTenantContext();

  if (!ctx) {
    redirect("/login?error=no_tenant_assigned");
  }

  const { tenant } = ctx;
  const db = getDb();

  const members: Member[] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.tenant_id, tenant.id))
    .orderBy(asc(membersTable.full_name))
    .limit(500);

  return (
    <ProfileLookupClient
      tenantName={tenant.name}
      initialMembers={members}
      initialSelectedId={searchParams?.id}
    />
  );
}
