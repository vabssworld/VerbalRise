import { NextResponse } from "next/server";
import { z } from "zod";
import { mapErrorToResponse } from "@/lib/auth/guards";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { createCollegePartnershipEnquiry } from "@/lib/workspace/service";

const enquirySchema = z.object({
  institutionName: z.string().min(2).max(160),
  contactPerson: z.string().min(2).max(120),
  workEmail: z.string().email().max(180),
  studentCountBand: z.string().min(1).max(60),
  city: z.string().min(2).max(80),
  programme: z.string().min(2).max(120),
  message: z.string().min(10).max(1500),
});

export async function POST(req: Request) {
  try {
    const ip = extractClientIp(req);
    const rl = await checkRateLimit({
      key: `college-enq:${ip}`,
      limit: 6,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Retry in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const parsed = enquirySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Complete all required enquiry fields." },
        { status: 400 }
      );
    }

    const saved = await createCollegePartnershipEnquiry(parsed.data);
    return NextResponse.json({ enquiry: saved }, { status: 201 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
