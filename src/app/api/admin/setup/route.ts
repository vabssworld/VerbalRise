import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { bootstrapDatabase } from "@/db/bootstrap";
import { isDatabaseConfigured } from "@/db";
import { users } from "@/db/schema";
import { mapErrorToResponse } from "@/lib/auth/guards";
import { setupInitialOwnerAccount } from "@/lib/auth/service";
import { attachSessionCookie } from "@/lib/auth/session";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";

const setupSchema = z.object({
  bootstrapToken: z.string().min(8).max(200),
  email: z.string().email().max(180),
  phone: z.string().min(7).max(24),
  fullName: z.string().min(2).max(120).default("Vaibhaavi Bhanuse"),
  password: z.string().min(12).max(128),
  confirmPassword: z.string().min(12).max(128),
});

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({
        needsSetup: false,
        databaseConfigured: false,
        bootstrapTokenConfigured: Boolean(process.env.OWNER_BOOTSTRAP_TOKEN),
      });
    }
    const db = await bootstrapDatabase();
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, "owner"))
      .limit(1);

    return NextResponse.json({
      needsSetup: existing.length === 0,
      databaseConfigured: true,
      bootstrapTokenConfigured: Boolean(process.env.OWNER_BOOTSTRAP_TOKEN),
    });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const ip = extractClientIp(req);
    const rl = await checkRateLimit({
      key: `admin-setup:${ip}`,
      limit: 8,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many setup attempts. Retry in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const parsed = setupSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid owner setup fields." },
        { status: 400 }
      );
    }

    const res = await setupInitialOwnerAccount({
      ...parsed.data,
      ipAddress: ip,
    });

    const response = NextResponse.json(
      {
        initialized: true,
        qrDataUrl: res.qrDataUrl,
        base32Secret: res.base32Secret,
        recoveryCodes: res.recoveryCodes,
      },
      { status: 201 }
    );
    attachSessionCookie(
      response,
      res.sessionInfo.signedCookie,
      res.sessionInfo.expiresAt
    );
    return response;
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
