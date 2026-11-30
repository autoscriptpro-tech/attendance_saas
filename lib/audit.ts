import { getDb } from "@/db";
import { audit_logs } from "@/db/schema";

interface AuditInput {
  tenantId?: string | null;
  actorUserId?: string | null;
  actorEmail: string;
  action: string;
  target?: string | null;
  details?: string | null;
}

export async function recordAuditLog(input: AuditInput): Promise<void> {
  try {
    const db = getDb();
    await db.insert(audit_logs).values({
      tenant_id: input.tenantId ?? null,
      actor_user_id: input.actorUserId ?? null,
      actor_email: input.actorEmail,
      action: input.action,
      target: input.target ?? null,
      details: input.details ?? null,
    });
  } catch (err) {
    console.error("Failed to record audit log:", err);
  }
}
