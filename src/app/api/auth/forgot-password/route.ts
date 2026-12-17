import { NextResponse } from "next/server";
import { z } from "zod";
import { mapErrorToResponse } from "@/lib/auth/guards";
import { requestPasswordResetCode } from "@/lib/auth/service";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";

const schema = z.object({
  email: z.string().email().max(180),
});

export async function POST(req: Request) {
  try {
    const ip = extractClientIp(req);
    const rl = await checkRateLimit({
      key: `pw-forgot:${ip}`,
      limit: 8,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Please retry in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid email required." }, { status: 400 });
    }

    const result = await requestPasswordResetCode(parsed.data.email, ip);
    return NextResponse.json({
      requested: true,
      ...result,
    });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
