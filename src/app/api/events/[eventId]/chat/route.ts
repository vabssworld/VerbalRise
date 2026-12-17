import { NextResponse } from "next/server";
import { eq, or } from "drizzle-orm";
import { z } from "zod";
import { bootstrapDatabase } from "@/db/bootstrap";
import { eventChatRooms } from "@/db/schema";
import { mapErrorToResponse, requireApiSession } from "@/lib/auth/guards";
import {
  blockChatParticipant,
  getChatRoomState,
  postEventChatMessage,
  reportEventChatMessage,
} from "@/lib/chat/service";

const postSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("message"),
    body: z.string().min(1).max(1000),
    messageType: z.enum(["text", "announcement"]).optional(),
  }),
  z.object({
    action: z.literal("report"),
    messageId: z.string().min(1),
    reason: z.string().min(4).max(300),
  }),
  z.object({
    action: z.literal("block"),
    targetUserId: z.string().min(1),
  }),
]);

async function resolveRoomId(eventOrRoomId: string): Promise<string | null> {
  const db = await bootstrapDatabase();
  const [room] = await db
    .select({ id: eventChatRooms.id })
    .from(eventChatRooms)
    .where(
      or(
        eq(eventChatRooms.id, eventOrRoomId),
        eq(eventChatRooms.eventId, eventOrRoomId)
      )
    )
    .limit(1);
  return room?.id ?? null;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const { eventId } = await context.params;
    const roomId = await resolveRoomId(eventId);
    if (!roomId) {
      return NextResponse.json({ error: "Event group chat not found." }, { status: 404 });
    }

    const url = new URL(req.url);
    const since = url.searchParams.get("since");
    const state = await getChatRoomState(auth.session, roomId, since);
    return NextResponse.json(state);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const { eventId } = await context.params;
    const roomId = await resolveRoomId(eventId);
    if (!roomId) {
      return NextResponse.json({ error: "Event group chat not found." }, { status: 404 });
    }

    const body = await req.json();
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid chat request." },
        { status: 400 }
      );
    }

    if (parsed.data.action === "message") {
      const created = await postEventChatMessage({
        session: auth.session,
        roomId,
        body: parsed.data.body,
        messageType: parsed.data.messageType,
      });
      return NextResponse.json({ message: created }, { status: 201 });
    }

    if (parsed.data.action === "report") {
      const rep = await reportEventChatMessage({
        session: auth.session,
        roomId,
        messageId: parsed.data.messageId,
        reason: parsed.data.reason,
      });
      return NextResponse.json(rep, { status: 201 });
    }

    const blocked = await blockChatParticipant({
      session: auth.session,
      roomId,
      targetUserId: parsed.data.targetUserId,
    });
    return NextResponse.json(blocked);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
