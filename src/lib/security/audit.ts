import crypto from "node:crypto";
import { bootstrapDatabase } from "@/db/bootstrap";
import { auditLogs } from "@/db/schema";

export async function recordAuditLog(input: {
  actorUserId?: string | null;
  actorRole?: string | null;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  ipAddress?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const db = await bootstrapDatabase();
    await db.insert(auditLogs).values({
      id: crypto.randomUUID(),
      actorUserId: input.actorUserId ?? null,
      actorRole: input.actorRole ?? null,
      action: input.action,
      targetType: input.targetType ?? null,
      targetId: input.targetId ?? null,
      ipAddress: input.ipAddress ?? null,
      metadata: input.metadata ?? {},
    });
  } catch {
    // Audit logging should never crash user requests if secondary write fails.
  }
}
