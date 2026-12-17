import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { bootstrapDatabase } from "@/db/bootstrap";
import { users } from "@/db/schema";
import { mapErrorToResponse, requireOwnerApiSession } from "@/lib/auth/guards";
import { moderateChatByOwner } from "@/lib/chat/service";
import { recordAuditLog } from "@/lib/security/audit";

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("delete_message"),
    messageId: z.string().min(1),
    reportId: z.string().optional(),
  }),
  z.object({
    action: z.literal("mute_member"),
    roomId: z.string().min(1),
    targetUserId: z.string().min(1),
    muteMinutes: z.number().int().min(5).max(10080).optional(),
  }),
  z.object({
    action: z.literal("dismiss_report"),
    reportId: z.string().min(1),
  }),
  z.object({
    action: z.literal("set_user_status"),
    targetUserId: z.string().min(1),
    status: z.enum(["active", "suspended"]),
  }),
]);

export async function POST(req: Request) {
  const auth = await requireOwnerApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid moderation action." }, { status: 400 });
    }

    if (parsed.data.action === "set_user_status") {
      if (parsed.data.targetUserId === auth.session.userId) {
        return NextResponse.json(
          { error: "Cannot suspend owner account." },
          { status: 400 }
        );
      }
      const db = await bootstrapDatabase();
      await db
        .update(users)
        .set({ status: parsed.data.status, updatedAt: new Date() })
        .where(eq(users.id, parsed.data.targetUserId));

      await recordAuditLog({
        actorUserId: auth.session.userId,
        actorRole: "owner",
        action: `OWNER_USER_STATUS_${parsed.data.status.toUpperCase()}`,
        targetId: parsed.data.targetUserId,
      });

      return NextResponse.json({ ok: true });
    }

    const res = await moderateChatByOwner({
      ownerId: auth.session.userId,
      ...parsed.data,
    });
    return NextResponse.json(res);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
