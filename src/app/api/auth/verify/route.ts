import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { bootstrapDatabase } from "@/db/bootstrap";
import { users } from "@/db/schema";
import { mapErrorToResponse } from "@/lib/auth/guards";
import {
  issueVerificationChallenge,
  verifyChallengeToken,
} from "@/lib/auth/service";
import { attachSessionCookie, createUserSession } from "@/lib/auth/session";
import { normalizeEmail, normalizePhoneNumber } from "@/lib/security/crypto";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";

const verifySchema = z.object({
  purpose: z.enum(["email_verify", "phone_verify"]),
  target: z.string().optional(),
  otp: z.string().min(4).max(12).optional(),
  linkToken: z.string().min(10).max(200).optional(),
});

const resendSchema = z.object({
  purpose: z.enum(["email_verify", "phone_verify"]),
  target: z.string().min(4).max(180),
});

export async function POST(req: Request) {
  try {
    const ip = extractClientIp(req);
    const rl = await checkRateLimit({
      key: `verify:${ip}`,
      limit: 20,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many verification attempts. Retry in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification request." }, { status: 400 });
    }

    const verified = await verifyChallengeToken({
      purpose: parsed.data.purpose,
      target: parsed.data.target,
      otp: parsed.data.otp,
      linkToken: parsed.data.linkToken,
      ipAddress: ip,
    });

    const db = await bootstrapDatabase();
    const [userRow] = await db
      .select()
      .from(users)
      .where(eq(users.id, verified.userId))
      .limit(1);

    const response = NextResponse.json({
      verified: true,
      purpose: parsed.data.purpose,
      target: verified.verifiedTarget,
    });

    // Sign newly verified user into their session cleanly
    if (
      userRow &&
      userRow.role === "user" &&
      userRow.emailVerifiedAt
    ) {
      const sessionInfo = await createUserSession({
        userId: userRow.id,
        twoFactorVerified: true,
        ipAddress: ip,
        userAgent: req.headers.get("user-agent"),
      });
      attachSessionCookie(response, sessionInfo.signedCookie, sessionInfo.expiresAt);
    }

    return response;
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function PUT(req: Request) {
  try {
    const ip = extractClientIp(req);
    const rl = await checkRateLimit({
      key: `resend:${ip}`,
      limit: 8,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Please wait ${rl.retryAfterSeconds}s before requesting another OTP.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = resendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid email or mobile number required." }, { status: 400 });
    }

    const db = await bootstrapDatabase();
    const isEmail = parsed.data.purpose === "email_verify";
    const normalizedTarget = isEmail
      ? normalizeEmail(parsed.data.target)
      : normalizePhoneNumber(parsed.data.target);

    const [userRow] = await db
      .select()
      .from(users)
      .where(isEmail ? eq(users.email, normalizedTarget) : eq(users.phone, normalizedTarget))
      .limit(1);

    if (!userRow) {
      return NextResponse.json({ resent: true, deliveryStatus: "not_found_silent" });
    }

    const challenge = await issueVerificationChallenge({
      userId: userRow.id,
      purpose: parsed.data.purpose,
      target: normalizedTarget,
    });

    return NextResponse.json({
      resent: true,
      deliveryStatus: challenge.deliveryStatus,
      devPreviewCode: challenge.devPreviewCode,
      devPreviewLink: challenge.devPreviewLink,
    });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
