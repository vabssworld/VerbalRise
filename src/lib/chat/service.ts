import crypto from "node:crypto";
import { and, asc, eq, gt, isNull } from "drizzle-orm";
import { bootstrapDatabase } from "@/db/bootstrap";
import {
  eventBookings,
  eventChatMembers,
  eventChatMessages,
  eventChatReports,
  eventChatRooms,
  events,
  userChatBlocks,
  users,
} from "@/db/schema";
import { ServiceValidationError } from "@/lib/auth/guards";
import { AuthenticatedSession } from "@/lib/auth/session";
import {
  createUserNotification,
  notifyPlatformOwner,
} from "@/lib/notifications/service";
import { recordAuditLog } from "@/lib/security/audit";
import { checkRateLimit } from "@/lib/security/rate-limit";

async function assertRoomAccess(session: AuthenticatedSession, roomId: string) {
  const db = await bootstrapDatabase();

  const [room] = await db
    .select({
      roomId: eventChatRooms.id,
      eventId: eventChatRooms.eventId,
      title: eventChatRooms.title,
      eventName: events.title,
      eventDate: events.dateLabel,
      eventTime: events.timeLabel,
      eventCity: events.city,
      eventVenue: events.venueAddress,
      eventStatus: events.status,
      announcement: events.announcement,
    })
    .from(eventChatRooms)
    .innerJoin(events, eq(eventChatRooms.eventId, events.id))
    .where(eq(eventChatRooms.id, roomId))
    .limit(1);

  if (!room) {
    throw new ServiceValidationError("Event group chat not found.", 404, "CHAT_NOT_FOUND");
  }

  if (session.role === "owner") {
    return { room, membership: null };
  }

  // Verify BOTH active membership AND confirmed non-cancelled event booking
  const [membership] = await db
    .select()
    .from(eventChatMembers)
    .where(
      and(
        eq(eventChatMembers.roomId, room.roomId),
        eq(eventChatMembers.userId, session.userId),
        isNull(eventChatMembers.removedAt)
      )
    )
    .limit(1);

  const [booking] = await db
    .select()
    .from(eventBookings)
    .where(
      and(
        eq(eventBookings.eventId, room.eventId),
        eq(eventBookings.userId, session.userId),
        eq(eventBookings.status, "confirmed")
      )
    )
    .limit(1);

  if (!membership || !booking) {
    throw new ServiceValidationError(
      "Only confirmed participants of this event can access its group chat.",
      403,
      "CHAT_FORBIDDEN"
    );
  }

  if (membership.mutedUntil && membership.mutedUntil.getTime() > Date.now()) {
    throw new ServiceValidationError(
      "Your messaging privilege in this chat is temporarily muted by moderation.",
      403,
      "CHAT_MUTED"
    );
  }

  return { room, membership };
}

export async function listUserAccessibleChatRooms(session: AuthenticatedSession) {
  const db = await bootstrapDatabase();

  if (session.role === "owner") {
    return await db
      .select({
        roomId: eventChatRooms.id,
        eventId: eventChatRooms.eventId,
        title: eventChatRooms.title,
        eventName: events.title,
        eventDate: events.dateLabel,
        eventCity: events.city,
        eventStatus: events.status,
      })
      .from(eventChatRooms)
      .innerJoin(events, eq(eventChatRooms.eventId, events.id));
  }

  return await db
    .select({
      roomId: eventChatRooms.id,
      eventId: eventChatRooms.eventId,
      title: eventChatRooms.title,
      eventName: events.title,
      eventDate: events.dateLabel,
      eventCity: events.city,
      eventStatus: events.status,
    })
    .from(eventChatMembers)
    .innerJoin(eventChatRooms, eq(eventChatMembers.roomId, eventChatRooms.id))
    .innerJoin(events, eq(eventChatRooms.eventId, events.id))
    .innerJoin(
      eventBookings,
      and(
        eq(eventBookings.eventId, events.id),
        eq(eventBookings.userId, session.userId),
        eq(eventBookings.status, "confirmed")
      )
    )
    .where(
      and(
        eq(eventChatMembers.userId, session.userId),
        isNull(eventChatMembers.removedAt)
      )
    );
}

export async function getChatRoomState(
  session: AuthenticatedSession,
  roomId: string,
  sinceIso?: string | null
) {
  const { room } = await assertRoomAccess(session, roomId);
  const db = await bootstrapDatabase();

  // Blocked users hidden for this viewer
  const blockedRows = await db
    .select({ blockedUserId: userChatBlocks.blockedUserId })
    .from(userChatBlocks)
    .where(eq(userChatBlocks.blockerId, session.userId));
  const blockedSet = new Set(blockedRows.map((b) => b.blockedUserId));

  // Public-safe participant projection: NEVER select email, phone, passwordHash, etc.
  const members = await db
    .select({
      userId: eventChatMembers.userId,
      role: eventChatMembers.role,
      joinedAt: eventChatMembers.joinedAt,
      displayName: users.displayName,
      city: users.city,
    })
    .from(eventChatMembers)
    .innerJoin(users, eq(eventChatMembers.userId, users.id))
    .where(
      and(eq(eventChatMembers.roomId, room.roomId), isNull(eventChatMembers.removedAt))
    );

  const sinceDate = sinceIso ? new Date(sinceIso) : null;
  const messagesQuery = sinceDate && !Number.isNaN(sinceDate.getTime())
    ? and(
        eq(eventChatMessages.roomId, room.roomId),
        isNull(eventChatMessages.deletedAt),
        gt(eventChatMessages.createdAt, sinceDate)
      )
    : and(
        eq(eventChatMessages.roomId, room.roomId),
        isNull(eventChatMessages.deletedAt)
      );

  const messages = await db
    .select({
      id: eventChatMessages.id,
      senderId: eventChatMessages.senderId,
      senderDisplayName: eventChatMessages.senderDisplayName,
      messageType: eventChatMessages.messageType,
      body: eventChatMessages.body,
      createdAt: eventChatMessages.createdAt,
    })
    .from(eventChatMessages)
    .where(messagesQuery)
    .orderBy(asc(eventChatMessages.createdAt))
    .limit(200);

  return {
    room,
    participants: members.filter((m) => !blockedSet.has(m.userId)),
    messages: messages.filter((m) => !blockedSet.has(m.senderId)),
    blockedUserIds: Array.from(blockedSet),
  };
}

export async function postEventChatMessage(params: {
  session: AuthenticatedSession;
  roomId: string;
  body: string;
  messageType?: "text" | "announcement";
}) {
  const { room } = await assertRoomAccess(params.session, params.roomId);
  const text = params.body.trim();
  if (text.length === 0 || text.length > 1000) {
    throw new ServiceValidationError(
      "Message must be between 1 and 1000 characters.",
      400,
      "INVALID_MESSAGE_LENGTH"
    );
  }

  const msgType =
    params.messageType === "announcement" && params.session.role === "owner"
      ? "announcement"
      : "text";

  const rl = await checkRateLimit({
    key: `chat:${params.roomId}:${params.session.userId}`,
    limit: 12,
    windowSeconds: 60,
  });
  if (!rl.allowed) {
    throw new ServiceValidationError(
      `Slow down — you can post again in ${rl.retryAfterSeconds}s.`,
      429,
      "CHAT_SPAM_RATE_LIMIT"
    );
  }

  const db = await bootstrapDatabase();
  const msgId = `cmsg-${crypto.randomUUID()}`;
  const senderLabel =
    params.session.role === "owner"
      ? "Organizer (VerbalRise)"
      : params.session.displayName;

  const [created] = await db
    .insert(eventChatMessages)
    .values({
      id: msgId,
      roomId: room.roomId,
      senderId: params.session.userId,
      senderDisplayName: senderLabel,
      messageType: msgType,
      body: text,
    })
    .returning({
      id: eventChatMessages.id,
      senderId: eventChatMessages.senderId,
      senderDisplayName: eventChatMessages.senderDisplayName,
      messageType: eventChatMessages.messageType,
      body: eventChatMessages.body,
      createdAt: eventChatMessages.createdAt,
    });

  // Notify confirmed members in-app for announcements (non-blocking)
  if (msgType === "announcement") {
    const members = await db
      .select({ userId: eventChatMembers.userId })
      .from(eventChatMembers)
      .where(
        and(eq(eventChatMembers.roomId, room.roomId), isNull(eventChatMembers.removedAt))
      );
    for (const m of members) {
      if (m.userId !== params.session.userId) {
        await createUserNotification({
          userId: m.userId,
          category: "chat",
          title: `Announcement in ${room.eventName}`,
          body: text.slice(0, 140),
          linkHref: `/app/events?chat=${room.roomId}`,
        });
      }
    }
  }

  return created;
}

export async function reportEventChatMessage(params: {
  session: AuthenticatedSession;
  roomId: string;
  messageId: string;
  reason: string;
}) {
  await assertRoomAccess(params.session, params.roomId);
  const cleanReason = params.reason.trim();
  if (cleanReason.length < 4 || cleanReason.length > 300) {
    throw new ServiceValidationError("Provide a short report reason (4–300 chars).", 400);
  }

  const db = await bootstrapDatabase();
  const [msg] = await db
    .select({ id: eventChatMessages.id })
    .from(eventChatMessages)
    .where(
      and(
        eq(eventChatMessages.id, params.messageId),
        eq(eventChatMessages.roomId, params.roomId)
      )
    )
    .limit(1);

  if (!msg) {
    throw new ServiceValidationError("Message not found in this room.", 404);
  }

  const reportId = `rep-${crypto.randomUUID()}`;
  await db.insert(eventChatReports).values({
    id: reportId,
    messageId: params.messageId,
    roomId: params.roomId,
    reporterId: params.session.userId,
    reason: cleanReason,
    status: "open",
  });

  await notifyPlatformOwner({
    category: "chat",
    title: "Cohort chat message reported",
    body: `${params.session.displayName} reported a message in room ${params.roomId}: "${cleanReason}"`,
    linkHref: "/admin?tab=moderation",
  });

  await recordAuditLog({
    actorUserId: params.session.userId,
    action: "CHAT_MESSAGE_REPORTED",
    targetType: "chat_message",
    targetId: params.messageId,
  });

  return { reportId, status: "open" };
}

export async function blockChatParticipant(params: {
  session: AuthenticatedSession;
  roomId: string;
  targetUserId: string;
}) {
  await assertRoomAccess(params.session, params.roomId);
  if (params.targetUserId === params.session.userId) {
    throw new ServiceValidationError("You cannot block yourself.", 400);
  }

  const db = await bootstrapDatabase();
  await db
    .insert(userChatBlocks)
    .values({
      id: `blk-${crypto.randomUUID()}`,
      blockerId: params.session.userId,
      blockedUserId: params.targetUserId,
    })
    .onConflictDoNothing({
      target: [userChatBlocks.blockerId, userChatBlocks.blockedUserId],
    });

  return { blocked: true };
}

export async function moderateChatByOwner(params: {
  ownerId: string;
  action: "delete_message" | "mute_member" | "dismiss_report";
  messageId?: string;
  roomId?: string;
  targetUserId?: string;
  reportId?: string;
  muteMinutes?: number;
}) {
  const db = await bootstrapDatabase();
  const now = new Date();

  if (params.action === "delete_message" && params.messageId) {
    await db
      .update(eventChatMessages)
      .set({ deletedAt: now, deletedBy: params.ownerId })
      .where(eq(eventChatMessages.id, params.messageId));
    if (params.reportId) {
      await db
        .update(eventChatReports)
        .set({ status: "resolved", resolvedBy: params.ownerId })
        .where(eq(eventChatReports.id, params.reportId));
    }
  } else if (
    params.action === "mute_member" &&
    params.roomId &&
    params.targetUserId
  ) {
    const muteUntil = new Date(
      now.getTime() + (params.muteMinutes ?? 60 * 24) * 60 * 1000
    );
    await db
      .update(eventChatMembers)
      .set({ mutedUntil: muteUntil })
      .where(
        and(
          eq(eventChatMembers.roomId, params.roomId),
          eq(eventChatMembers.userId, params.targetUserId)
        )
      );
  } else if (params.action === "dismiss_report" && params.reportId) {
    await db
      .update(eventChatReports)
      .set({ status: "dismissed", resolvedBy: params.ownerId })
      .where(eq(eventChatReports.id, params.reportId));
  }

  await recordAuditLog({
    actorUserId: params.ownerId,
    actorRole: "owner",
    action: `OWNER_CHAT_${params.action.toUpperCase()}`,
    targetId: params.messageId ?? params.targetUserId ?? params.reportId ?? null,
  });

  return { ok: true };
}
