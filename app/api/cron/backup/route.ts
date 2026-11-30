import { NextResponse } from "next/server";
import { desc, eq, gte } from "drizzle-orm";
import { getDb } from "@/db";
import { attendance_logs, members, tenants } from "@/db/schema";
import { uploadObject } from "@/lib/storage";
import { recordAuditLog } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const db = getDb();
    const activeTenants = await db
      .select()
      .from(tenants)
      .where(gte(tenants.valid_until, new Date().toISOString()));

    const dateTag = new Date().toISOString().split("T")[0];
    const backedUp: string[] = [];

    for (const tenant of activeTenants) {
      const [tenantMembers, tenantLogs] = await Promise.all([
        db.select().from(members).where(eq(members.tenant_id, tenant.id)),
        db
          .select()
          .from(attendance_logs)
          .where(eq(attendance_logs.tenant_id, tenant.id))
          .orderBy(desc(attendance_logs.scanned_at)),
      ]);

      const payload = JSON.stringify({
        exportedAt: new Date().toISOString(),
        tenant: { id: tenant.id, name: tenant.name },
        membersCount: tenantMembers.length,
        logsCount: tenantLogs.length,
        members: tenantMembers,
        attendance_logs: tenantLogs,
      });

      const key = `backups/${tenant.id}/${dateTag}.json`;
      await uploadObject(key, payload, "application/json");
      await recordAuditLog({
        tenantId: tenant.id,
        actorEmail: "system@cron",
        action: "backup.scheduled",
        target: key,
        details: `members=${tenantMembers.length}, logs=${tenantLogs.length}`,
      });
      backedUp.push(tenant.id);
    }

    return NextResponse.json({
      ok: true,
      tenantsBackedUp: backedUp.length,
      date: dateTag,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Cron backup failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
