import { NextResponse } from "next/server";
import { z } from "zod";
import { mapErrorToResponse } from "@/lib/auth/guards";
import { completePasswordReset } from "@/lib/auth/service";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";

const schema = z.object({
  email: z.string().email().max(180),
  otp: z.string().min(4).max(12).optional(),
  linkToken: z.string().min(10).max(200).optional(),
  newPassword: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128),
});

export async function POST(req: Request) {
  try {
    const ip = extractClientIp(req);
    const rl = await checkRateLimit({
      key: `pw-reset:${ip}`,
      limit: 10,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many reset attempts. Retry in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reset request." },
        { status: 400 }
      );
    }

    await completePasswordReset({
      ...parsed.data,
      ipAddress: ip,
    });

    return NextResponse.json({ reset: true });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
