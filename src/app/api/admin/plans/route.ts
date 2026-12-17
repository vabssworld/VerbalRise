import { NextResponse } from "next/server";
import { z } from "zod";
import { updatePlanByOwner } from "@/lib/admin/service";
import { mapErrorToResponse, requireOwnerApiSession } from "@/lib/auth/guards";

const schema = z.object({
  planId: z.string().min(1),
  name: z.string().min(2).max(80).optional(),
  priceInr: z.number().int().min(0).max(50000).optional(),
  durationDays: z.number().int().min(1).max(3650).optional(),
  summary: z.string().min(10).max(300).optional(),
  features: z.array(z.string()).min(1).optional(),
  limits: z
    .object({
      dailyTextSessions: z.number().int().min(1).max(10000),
      monthlyVoiceAnalyses: z.number().int().min(0).max(10000),
      advancedVoiceAnalysis: z.boolean(),
      proScenarios: z.boolean(),
      proAnalytics: z.boolean(),
      priorityEvents: z.boolean(),
    })
    .optional(),
  active: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireOwnerApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid plan payload." },
        { status: 400 }
      );
    }

    const updated = await updatePlanByOwner({
      ownerId: auth.session.userId,
      ...parsed.data,
    });
    return NextResponse.json({ plan: updated });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
