import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { bootstrapDatabase } from "@/db/bootstrap";
import { notifications } from "@/db/schema";
import { mapErrorToResponse, requireApiSession } from "@/lib/auth/guards";
import {
  completeUserMission,
  getUserWorkspaceSnapshot,
  savePracticeSessionRecord,
  saveUserOnboarding,
} from "@/lib/workspace/service";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save-onboarding"),
    answers: z.any(),
  }),
  z.object({
    action: z.literal("save-practice"),
    sessionRecord: z.any(),
  }),
  z.object({
    action: z.literal("complete-mission"),
    missionId: z.string().min(1),
    missionTitle: z.string().min(1),
    skillFocus: z.string().min(1),
    xpEarned: z.number().int().min(1).max(500),
    reflection: z.string().min(15).max(3000),
    criteriaChecked: z.array(z.string()).min(1),
  }),
  z.object({
    action: z.literal("mark-notifications-read"),
  }),
]);

export async function GET(req: Request) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const snapshot = await getUserWorkspaceSnapshot(auth.session.userId);
    return NextResponse.json({
      session: auth.session,
      ...snapshot,
    });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function POST(req: Request) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid workspace request." },
        { status: 400 }
      );
    }

    if (parsed.data.action === "save-onboarding") {
      const saved = await saveUserOnboarding(auth.session, parsed.data.answers);
      return NextResponse.json(saved);
    }

    if (parsed.data.action === "save-practice") {
      const saved = await savePracticeSessionRecord(
        auth.session,
        parsed.data.sessionRecord
      );
      return NextResponse.json(saved);
    }

    if (parsed.data.action === "complete-mission") {
      const created = await completeUserMission(auth.session, parsed.data);
      return NextResponse.json({ completed: created });
    }

    if (parsed.data.action === "mark-notifications-read") {
      const db = await bootstrapDatabase();
      await db
        .update(notifications)
        .set({ readAt: new Date() })
        .where(
          and(
            eq(notifications.userId, auth.session.userId),
            eq(notifications.audience, "user"),
            sql`${notifications.readAt} IS NULL`
          )
        );
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
