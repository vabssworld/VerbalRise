import { NextResponse } from "next/server";
import { z } from "zod";
import { mapErrorToResponse, requireOwnerApiSession } from "@/lib/auth/guards";
import { reconcilePaymentByOwner } from "@/lib/payments/service";
import { extractClientIp } from "@/lib/security/rate-limit";

const schema = z.object({
  transactionId: z.string().min(1),
  decision: z.enum(["verify", "reject", "mark_failed", "refund"]),
  note: z.string().max(300).optional(),
});

export async function POST(req: Request) {
  const auth = await requireOwnerApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payment decision." }, { status: 400 });
    }

    const res = await reconcilePaymentByOwner({
      ownerId: auth.session.userId,
      transactionId: parsed.data.transactionId,
      decision: parsed.data.decision,
      note: parsed.data.note,
      ipAddress: extractClientIp(req),
    });

    return NextResponse.json(res);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
