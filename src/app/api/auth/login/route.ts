import { NextResponse } from "next/server";
import { z } from "zod";
import { mapErrorToResponse } from "@/lib/auth/guards";
import { authenticateWithPassword } from "@/lib/auth/service";
import { attachSessionCookie } from "@/lib/auth/session";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";

const loginSchema = z.object({
  identifier: z.string().min(3).max(180),
  password: z.string().min(1).max(128),
});

export async function POST(req: Request) {
  try {
    const ip = extractClientIp(req);
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter your email/mobile number and password." },
        { status: 400 }
      );
    }

    const ipLimit = await checkRateLimit({
      key: `login-ip:${ip}`,
      limit: 25,
      windowSeconds: 900,
    });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: `Too many login attempts. Retry in ${ipLimit.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } }
      );
    }

    const idLimit = await checkRateLimit({
      key: `login-id:${parsed.data.identifier.trim().toLowerCase()}`,
      limit: 8,
      windowSeconds: 900,
    });
    if (!idLimit.allowed) {
      return NextResponse.json(
        { error: `Account temporarily locked due to failed attempts. Retry in ${idLimit.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(idLimit.retryAfterSeconds) } }
      );
    }

    const auth = await authenticateWithPassword({
      identifier: parsed.data.identifier,
      password: parsed.data.password,
      ipAddress: ip,
      userAgent: req.headers.get("user-agent"),
    });

    const response = NextResponse.json({
      authenticated: true,
      user: auth.user,
      requiresTwoFactor: auth.requiresTwoFactor,
      mustEnrollTwoFactor: auth.mustEnrollTwoFactor,
    });
    attachSessionCookie(
      response,
      auth.sessionInfo.signedCookie,
      auth.sessionInfo.expiresAt
    );
    return response;
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
