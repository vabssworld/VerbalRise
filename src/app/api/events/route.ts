import { NextResponse } from "next/server";
import { z } from "zod";
import { INITIAL_EVENTS } from "@/db/bootstrap";
import { isDatabaseConfigured } from "@/db";
import { mapErrorToResponse, requireApiSession } from "@/lib/auth/guards";
import { getSessionFromRequest } from "@/lib/auth/session";
import { listUserAccessibleChatRooms } from "@/lib/chat/service";
import {
  bookEventSeat,
  cancelEventBooking,
  listEventsDirectory,
  listUserEventBookings,
} from "@/lib/events/service";
import { extractClientIp } from "@/lib/security/rate-limit";

const eventActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("book"),
    eventId: z.string().min(1),
    paymentTransactionId: z.string().optional(),
  }),
  z.object({
    action: z.literal("cancel"),
    eventId: z.string().min(1),
  }),
]);

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const city = url.searchParams.get("city") ?? undefined;
    const category = url.searchParams.get("category") ?? undefined;
    const search = url.searchParams.get("q") ?? undefined;
    const latParam = url.searchParams.get("lat");
    const lngParam = url.searchParams.get("lng");
    const userLat = latParam ? Number(latParam) : null;
    const userLng = lngParam ? Number(lngParam) : null;

    if (!isDatabaseConfigured()) {
      return NextResponse.json({
        events: INITIAL_EVENTS.map((e) => ({
          ...e,
          seatsRemaining: e.capacity,
          isFull: false,
          distanceKm: null,
          userBooking: null,
        })),
        myBookings: [],
        chatRooms: [],
        databaseConfigured: false,
      });
    }

    const session = await getSessionFromRequest(req);
    const events = await listEventsDirectory({
      userId: session?.userId ?? null,
      city,
      category,
      search,
      userLat: Number.isFinite(userLat) ? userLat : null,
      userLng: Number.isFinite(userLng) ? userLng : null,
    });

    const myBookings = session ? await listUserEventBookings(session.userId) : [];
    const chatRooms = session ? await listUserAccessibleChatRooms(session) : [];

    return NextResponse.json({
      events,
      myBookings,
      chatRooms,
      databaseConfigured: true,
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
    const parsed = eventActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid event booking request." }, { status: 400 });
    }

    const ip = extractClientIp(req);
    if (parsed.data.action === "book") {
      const result = await bookEventSeat({
        session: auth.session,
        eventId: parsed.data.eventId,
        paymentTransactionId: parsed.data.paymentTransactionId,
        ipAddress: ip,
      });
      return NextResponse.json(result, { status: 201 });
    }

    const cancelled = await cancelEventBooking({
      session: auth.session,
      eventId: parsed.data.eventId,
      ipAddress: ip,
    });
    return NextResponse.json(cancelled);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
