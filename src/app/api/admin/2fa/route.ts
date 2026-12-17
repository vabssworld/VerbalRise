import { NextResponse } from "next/server";
import { z } from "zod";
import { mapErrorToResponse, requireOwnerApiSession } from "@/lib/auth/guards";
import {
  beginOwnerTotpEnrollment,
  verifyOwnerTwoFactorChallenge,
} from "@/lib/auth/service";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";

const postSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("begin-enroll"),
  }),
  z.object({
    action: z.literal("verify"),
    code: z.string().min(6).max(20),
  }),
]);

export async function POST(req: Request) {
  const auth = await requireOwnerApiSession(req, {
    allowUnverifiedTwoFactor: true,
  });
  if (!auth.ok) return auth.response;

  try {
    const ip = extractClientIp(req);
    const rl = await checkRateLimit({
      key: `admin-2fa:${auth.session.userId}:${ip}`,
      limit: 10,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many 2FA attempts. Retry in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const parsed = postSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid 2FA request." }, { status: 400 });
    }

    if (parsed.data.action === "begin-enroll") {
      if (auth.session.twoFactorEnabled && !auth.session.twoFactorVerified) {
        return NextResponse.json(
          { error: "Verify your active 2FA code first before re-enrolling." },
          { status: 403 }
        );
      }
      const res = await beginOwnerTotpEnrollment(auth.session);
      return NextResponse.json(res);
    }

    const verified = await verifyOwnerTwoFactorChallenge({
      session: auth.session,
      code: parsed.data.code,
      ipAddress: ip,
    });
    return NextResponse.json(verified);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
