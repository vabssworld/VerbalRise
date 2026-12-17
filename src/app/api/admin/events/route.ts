import { NextResponse } from "next/server";
import { z } from "zod";
import {
  cancelEventByOwner,
  createOrUpdateEventByOwner,
} from "@/lib/admin/service";
import { mapErrorToResponse, requireOwnerApiSession } from "@/lib/auth/guards";

const upsertSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(3).max(160),
  description: z.string().min(10).max(1500),
  category: z.string().min(2).max(80),
  eventType: z.enum(["meetup", "workshop", "cohort"]),
  format: z.enum(["in_person", "online", "hybrid"]),
  city: z.string().min(2).max(80),
  locality: z.string().min(2).max(80),
  venueAddress: z.string().min(4).max(300),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  hostName: z.string().min(2).max(120),
  skillFocus: z.string().min(2).max(80),
  startAt: z.string().min(8),
  endAt: z.string().min(8),
  dateLabel: z.string().min(3).max(80),
  timeLabel: z.string().min(3).max(80),
  capacity: z.number().int().min(1).max(1000),
  priceInr: z.number().int().min(0).max(50000),
  announcement: z.string().max(500).nullable().optional(),
  vrNote: z.string().max(400).nullable().optional(),
});

const cancelSchema = z.object({
  eventId: z.string().min(1),
  reason: z.string().max(300).optional(),
});

export async function POST(req: Request) {
  const auth = await requireOwnerApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const parsed = upsertSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid event details." },
        { status: 400 }
      );
    }

    const evt = await createOrUpdateEventByOwner({
      ownerId: auth.session.userId,
      ...parsed.data,
    });
    return NextResponse.json({ event: evt }, { status: 201 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function PATCH(req: Request) {
  const auth = await requireOwnerApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const parsed = cancelSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Event ID required." }, { status: 400 });
    }

    const res = await cancelEventByOwner({
      ownerId: auth.session.userId,
      eventId: parsed.data.eventId,
      reason: parsed.data.reason,
    });
    return NextResponse.json(res);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
