import crypto from "node:crypto";
import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { bootstrapDatabase } from "@/db/bootstrap";
import {
  eventBookings,
  eventChatMembers,
  eventChatMessages,
  eventChatRooms,
  events,
  paymentTransactions,
  users,
} from "@/db/schema";
import { ServiceValidationError } from "@/lib/auth/guards";
import { AuthenticatedSession } from "@/lib/auth/session";
import {
  createUserNotification,
  notifyPlatformOwner,
} from "@/lib/notifications/service";
import { recordAuditLog } from "@/lib/security/audit";

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export async function listEventsDirectory(params?: {
  userId?: string | null;
  city?: string;
  category?: string;
  search?: string;
  userLat?: number | null;
  userLng?: number | null;
}) {
  const db = await bootstrapDatabase();

  const allEvents = await db
    .select()
    .from(events)
    .orderBy(asc(events.startAt));

  let bookingMap = new Map<string, { id: string; status: string; waitlistPosition: number | null }>();
  if (params?.userId) {
    const bookings = await db
      .select({
        id: eventBookings.id,
        eventId: eventBookings.eventId,
        status: eventBookings.status,
        waitlistPosition: eventBookings.waitlistPosition,
      })
      .from(eventBookings)
      .where(eq(eventBookings.userId, params.userId));
    bookingMap = new Map(bookings.map((b) => [b.eventId, b]));
  }

  const filtered = allEvents.filter((evt) => {
    if (params?.city && params.city !== "All" && evt.city !== params.city) {
      return false;
    }
    if (params?.category && params.category !== "All" && evt.category !== params.category) {
      return false;
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      const hay = `${evt.title} ${evt.description} ${evt.locality} ${evt.city} ${evt.hostName} ${evt.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const enriched = filtered.map((evt) => {
    const userBooking = bookingMap.get(evt.id) ?? null;
    const seatsRemaining = Math.max(0, evt.capacity - evt.bookedCount);
    const distanceKm =
      params?.userLat != null && params?.userLng != null
        ? haversineKm(params.userLat, params.userLng, evt.latitude, evt.longitude)
        : null;

    return {
      ...evt,
      seatsRemaining,
      isFull: seatsRemaining === 0,
      distanceKm,
      userBooking,
    };
  });

  if (params?.userLat != null && params?.userLng != null) {
    enriched.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  }

  return enriched;
}

export async function bookEventSeat(params: {
  session: AuthenticatedSession;
  eventId: string;
  paymentTransactionId?: string | null;
  ipAddress?: string | null;
}) {
  const db = await bootstrapDatabase();
  const now = new Date();

  const outcome = await db.transaction(async (trx) => {
    const [evt] = await trx
      .select()
      .from(events)
      .where(eq(events.id, params.eventId))
      .limit(1);

    if (!evt) {
      throw new ServiceValidationError("Event not found.", 404, "EVENT_NOT_FOUND");
    }
    if (evt.status !== "upcoming") {
      throw new ServiceValidationError(
        "This event is no longer accepting registrations.",
        409,
        "EVENT_CLOSED"
      );
    }

    const [existingBooking] = await trx
      .select()
      .from(eventBookings)
      .where(
        and(
          eq(eventBookings.eventId, evt.id),
          eq(eventBookings.userId, params.session.userId)
        )
      )
      .limit(1);

    if (existingBooking && existingBooking.status === "confirmed") {
      throw new ServiceValidationError(
        "You already have a confirmed seat for this event.",
        409,
        "ALREADY_BOOKED"
      );
    }
    if (existingBooking && existingBooking.status === "waitlisted") {
      throw new ServiceValidationError(
        "You are already on the waitlist for this event.",
        409,
        "ALREADY_WAITLISTED"
      );
    }

    // Paid workshops/events require a verified payment or explicitly zero fee
    if (evt.priceInr > 0) {
      if (!params.paymentTransactionId) {
        throw new ServiceValidationError(
          `This event has a registration fee of ₹${evt.priceInr}. Complete UPI or gateway payment verification before confirming your seat.`,
          402,
          "PAYMENT_REQUIRED"
        );
      }
      const [verifiedPay] = await trx
        .select()
        .from(paymentTransactions)
        .where(
          and(
            eq(paymentTransactions.id, params.paymentTransactionId),
            eq(paymentTransactions.userId, params.session.userId),
            eq(paymentTransactions.status, "verified")
          )
        )
        .limit(1);

      if (!verifiedPay) {
        throw new ServiceValidationError(
          "Payment could not be verified for this seat booking.",
          402,
          "PAYMENT_UNVERIFIED"
        );
      }
    }

    // Atomic seat allocation check: guarantees no overbooking even under concurrent requests
    const incremented = await trx
      .update(events)
      .set({
        bookedCount: sql`${events.bookedCount} + 1`,
        updatedAt: now,
      })
      .where(
        and(
          eq(events.id, evt.id),
          eq(events.status, "upcoming"),
          sql`${events.bookedCount} < ${events.capacity}`
        )
      )
      .returning({ bookedCount: events.bookedCount });

    const bookingId = existingBooking?.id ?? `bk-${crypto.randomUUID()}`;

    if (incremented.length > 0) {
      if (existingBooking) {
        await trx
          .update(eventBookings)
          .set({
            status: "confirmed",
            waitlistPosition: null,
            cancelledAt: null,
            bookedAt: now,
            paymentTransactionId: params.paymentTransactionId ?? null,
          })
          .where(eq(eventBookings.id, existingBooking.id));
      } else {
        await trx.insert(eventBookings).values({
          id: bookingId,
          eventId: evt.id,
          userId: params.session.userId,
          status: "confirmed",
          paymentTransactionId: params.paymentTransactionId ?? null,
        });
      }

      // Ensure single shared cohort chat room exists and add confirmed participant
      let [room] = await trx
        .select()
        .from(eventChatRooms)
        .where(eq(eventChatRooms.eventId, evt.id))
        .limit(1);

      if (!room) {
        const roomId = `room-${evt.id}`;
        await trx
          .insert(eventChatRooms)
          .values({
            id: roomId,
            eventId: evt.id,
            title: `${evt.title} (${evt.dateLabel})`,
          })
          .onConflictDoNothing({ target: eventChatRooms.eventId });
        [room] = await trx
          .select()
          .from(eventChatRooms)
          .where(eq(eventChatRooms.eventId, evt.id))
          .limit(1);
      }

      if (room) {
        await trx
          .insert(eventChatMembers)
          .values({
            id: `cm-${crypto.randomUUID()}`,
            roomId: room.id,
            userId: params.session.userId,
            role: params.session.role === "owner" ? "organizer" : "participant",
            joinedAt: now,
            removedAt: null,
          })
          .onConflictDoUpdate({
            target: [eventChatMembers.roomId, eventChatMembers.userId],
            set: { removedAt: null, joinedAt: now },
          });

        await trx.insert(eventChatMessages).values({
          id: `cmsg-${crypto.randomUUID()}`,
          roomId: room.id,
          senderId: params.session.userId,
          senderDisplayName: params.session.displayName,
          messageType: "system",
          body: `${params.session.displayName} joined the event cohort chat.`,
        });
      }

      return {
        bookingId,
        status: "confirmed" as const,
        event: evt,
        roomId: room?.id ?? null,
        waitlistPosition: null,
      };
    }

    // Full capacity -> place onto waiting list atomically
    const [waitCountRow] = await trx
      .select({ count: sql<number>`count(*)::int` })
      .from(eventBookings)
      .where(
        and(eq(eventBookings.eventId, evt.id), eq(eventBookings.status, "waitlisted"))
      );
    const waitlistPos = (waitCountRow?.count ?? 0) + 1;

    if (existingBooking) {
      await trx
        .update(eventBookings)
        .set({
          status: "waitlisted",
          waitlistPosition: waitlistPos,
          cancelledAt: null,
          bookedAt: now,
        })
        .where(eq(eventBookings.id, existingBooking.id));
    } else {
      await trx.insert(eventBookings).values({
        id: bookingId,
        eventId: evt.id,
        userId: params.session.userId,
        status: "waitlisted",
        waitlistPosition: waitlistPos,
      });
    }

    return {
      bookingId,
      status: "waitlisted" as const,
      event: evt,
      roomId: null,
      waitlistPosition: waitlistPos,
    };
  });

  await recordAuditLog({
    actorUserId: params.session.userId,
    action:
      outcome.status === "confirmed"
        ? "EVENT_BOOKING_CONFIRMED"
        : "EVENT_BOOKING_WAITLISTED",
    targetType: "event",
    targetId: outcome.event.id,
    ipAddress: params.ipAddress ?? null,
  });

  if (outcome.status === "confirmed") {
    await createUserNotification({
      userId: params.session.userId,
      category: "event",
      title: `Booking confirmed: ${outcome.event.title}`,
      body: `Seat confirmed for ${outcome.event.dateLabel} (${outcome.event.city}). You have been automatically added to the event cohort group chat.`,
      linkHref: outcome.roomId ? `/app/events?chat=${outcome.roomId}` : "/app/events",
      sendEmail: true,
    });
  } else {
    await createUserNotification({
      userId: params.session.userId,
      category: "event",
      title: `Waitlisted (#${outcome.waitlistPosition}): ${outcome.event.title}`,
      body: `This session is currently full. You are #${outcome.waitlistPosition} on the waiting list.`,
      linkHref: "/app/events",
      sendEmail: true,
    });
  }

  await notifyPlatformOwner({
    category: "event",
    title:
      outcome.status === "confirmed"
        ? `New event registration: ${outcome.event.title}`
        : `New waitlist entry: ${outcome.event.title}`,
    body: `${params.session.displayName} (${params.session.city}) ${outcome.status} for ${outcome.event.dateLabel}.`,
    linkHref: "/admin?tab=events",
  });

  return outcome;
}

export async function cancelEventBooking(params: {
  session: AuthenticatedSession;
  eventId: string;
  ipAddress?: string | null;
}) {
  const db = await bootstrapDatabase();
  const now = new Date();

  const outcome = await db.transaction(async (trx) => {
    const [booking] = await trx
      .select()
      .from(eventBookings)
      .where(
        and(
          eq(eventBookings.eventId, params.eventId),
          eq(eventBookings.userId, params.session.userId)
        )
      )
      .limit(1);

    if (!booking || booking.status === "cancelled") {
      throw new ServiceValidationError("No active booking found to cancel.", 404);
    }

    const wasConfirmed = booking.status === "confirmed";

    await trx
      .update(eventBookings)
      .set({ status: "cancelled", cancelledAt: now, waitlistPosition: null })
      .where(eq(eventBookings.id, booking.id));

    const [evt] = await trx
      .select()
      .from(events)
      .where(eq(events.id, params.eventId))
      .limit(1);

    // Remove user from event group chat access upon cancellation
    const [room] = await trx
      .select()
      .from(eventChatRooms)
      .where(eq(eventChatRooms.eventId, params.eventId))
      .limit(1);

    if (room) {
      await trx
        .update(eventChatMembers)
        .set({ removedAt: now })
        .where(
          and(
            eq(eventChatMembers.roomId, room.id),
            eq(eventChatMembers.userId, params.session.userId),
            ne(eventChatMembers.role, "organizer")
          )
        );
    }

    let promotedUserId: string | null = null;
    if (wasConfirmed) {
      // Check oldest waitlisted member to promote while keeping seat booked
      const [nextWaitlisted] = await trx
        .select()
        .from(eventBookings)
        .where(
          and(
            eq(eventBookings.eventId, params.eventId),
            eq(eventBookings.status, "waitlisted")
          )
        )
        .orderBy(asc(eventBookings.bookedAt))
        .limit(1);

      if (nextWaitlisted) {
        promotedUserId = nextWaitlisted.userId;
        await trx
          .update(eventBookings)
          .set({ status: "confirmed", waitlistPosition: null, bookedAt: now })
          .where(eq(eventBookings.id, nextWaitlisted.id));

        if (room) {
          const [promotedUser] = await trx
            .select({ displayName: users.displayName })
            .from(users)
            .where(eq(users.id, nextWaitlisted.userId))
            .limit(1);

          await trx
            .insert(eventChatMembers)
            .values({
              id: `cm-${crypto.randomUUID()}`,
              roomId: room.id,
              userId: nextWaitlisted.userId,
              role: "participant",
              joinedAt: now,
              removedAt: null,
            })
            .onConflictDoUpdate({
              target: [eventChatMembers.roomId, eventChatMembers.userId],
              set: { removedAt: null, joinedAt: now },
            });

          await trx.insert(eventChatMessages).values({
            id: `cmsg-${crypto.randomUUID()}`,
            roomId: room.id,
            senderId: nextWaitlisted.userId,
            senderDisplayName: promotedUser?.displayName ?? "Member",
            messageType: "system",
            body: `${promotedUser?.displayName ?? "Member"} moved off the waitlist and joined the cohort.`,
          });
        }
      } else {
        await trx
          .update(events)
          .set({
            bookedCount: sql`GREATEST(0, ${events.bookedCount} - 1)`,
            updatedAt: now,
          })
          .where(eq(events.id, params.eventId));
      }
    }

    return {
      eventTitle: evt?.title ?? params.eventId,
      wasConfirmed,
      promotedUserId,
    };
  });

  await recordAuditLog({
    actorUserId: params.session.userId,
    action: "EVENT_BOOKING_CANCELLED",
    targetType: "event",
    targetId: params.eventId,
    ipAddress: params.ipAddress ?? null,
  });

  await createUserNotification({
    userId: params.session.userId,
    category: "event",
    title: `Booking cancelled: ${outcome.eventTitle}`,
    body: "Your seat registration was cancelled and your event group chat access was closed.",
    linkHref: "/app/events",
  });

  await notifyPlatformOwner({
    category: "event",
    title: `Event booking cancelled: ${outcome.eventTitle}`,
    body: `${params.session.displayName} cancelled their registration.`,
    linkHref: "/admin?tab=events",
  });

  if (outcome.promotedUserId) {
    await createUserNotification({
      userId: outcome.promotedUserId,
      category: "event",
      title: `Seat confirmed from waitlist: ${outcome.eventTitle}`,
      body: "A spot opened up and you are now confirmed! You have been added to the event group chat.",
      linkHref: "/app/events",
      sendEmail: true,
    });
  }

  return { cancelled: true };
}

export async function getEventChatRoomForUser(userId: string, eventId: string) {
  const db = await bootstrapDatabase();
  const [room] = await db
    .select()
    .from(eventChatRooms)
    .where(eq(eventChatRooms.eventId, eventId))
    .limit(1);
  return room ?? null;
}

export async function listUserEventBookings(userId: string) {
  const db = await bootstrapDatabase();
  return await db
    .select({
      bookingId: eventBookings.id,
      status: eventBookings.status,
      waitlistPosition: eventBookings.waitlistPosition,
      bookedAt: eventBookings.bookedAt,
      event: events,
    })
    .from(eventBookings)
    .innerJoin(events, eq(eventBookings.eventId, events.id))
    .where(eq(eventBookings.userId, userId))
    .orderBy(desc(eventBookings.bookedAt));
}
