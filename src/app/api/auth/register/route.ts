import { NextResponse } from "next/server";
import { z } from "zod";
import { mapErrorToResponse } from "@/lib/auth/guards";
import { registerUserAccount } from "@/lib/auth/service";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";

const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email().max(180),
  phone: z.string().min(7).max(24),
  password: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128),
  acceptTerms: z.literal(true),
  acceptPrivacy: z.literal(true),
  city: z.string().max(80).optional(),
  ageRange: z.string().max(24).optional(),
  roleStatus: z.enum(["student", "graduate", "professional"]).optional(),
  fieldOrOccupation: z.string().max(120).optional(),
});

export async function POST(req: Request) {
  try {
    const ip = extractClientIp(req);
    const rl = await checkRateLimit({
      key: `reg:${ip}`,
      limit: 12,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many registration attempts. Retry in ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Please complete all required registration fields and accept Terms & Privacy Policy.",
        },
        { status: 400 }
      );
    }

    const result = await registerUserAccount({
      ...parsed.data,
      ipAddress: ip,
    });

    return NextResponse.json(
      {
        registered: true,
        ...result,
      },
      { status: 201 }
    );
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
