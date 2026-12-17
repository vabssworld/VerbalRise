import crypto from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { bootstrapDatabase } from "@/db/bootstrap";
import {
  PlanLimitsConfig,
  sessions,
  subscriptionPlans,
  subscriptions,
  users,
} from "@/db/schema";
import {
  generateOpaqueToken,
  sha256Hex,
  signSessionCookie,
  verifySessionCookie,
} from "@/lib/security/crypto";

export const SESSION_COOKIE_NAME = "vr_session";
const SESSION_TTL_DAYS = 14;

export interface AuthenticatedSession {
  sessionId: string;
  userId: string;
  role: "user" | "owner";
  fullName: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
  phone: string;
  phoneVerified: boolean;
  city: string;
  ageRange: string;
  roleStatus: "student" | "graduate" | "professional";
  fieldOrOccupation: string | null;
  status: "active" | "suspended" | "pending_deletion";
  twoFactorEnabled: boolean;
  twoFactorVerified: boolean;
  planId: string;
  planTier: "free" | "student_premium" | "professional_premium";
  planName: string;
  planExpiresAt: string | null;
  limits: PlanLimitsConfig;
}

const DEFAULT_FREE_LIMITS: PlanLimitsConfig = {
  dailyTextSessions: 3,
  monthlyVoiceAnalyses: 2,
  advancedVoiceAnalysis: false,
  proScenarios: false,
  proAnalytics: false,
  priorityEvents: false,
};

export async function createUserSession(params: {
  userId: string;
  twoFactorVerified?: boolean;
  userAgent?: string | null;
  ipAddress?: string | null;
}): Promise<{ rawToken: string; signedCookie: string; expiresAt: Date; sessionId: string }> {
  const db = await bootstrapDatabase();
  const rawToken = generateOpaqueToken(32);
  const tokenHash = sha256Hex(rawToken);
  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    id: sessionId,
    userId: params.userId,
    tokenHash,
    twoFactorVerified: Boolean(params.twoFactorVerified),
    userAgent: params.userAgent ?? null,
    ipAddress: params.ipAddress ?? null,
    expiresAt,
  });

  await db
    .update(users)
    .set({ lastLoginAt: new Date(), updatedAt: new Date() })
    .where(eq(users.id, params.userId));

  return {
    sessionId,
    rawToken,
    signedCookie: signSessionCookie(rawToken),
    expiresAt,
  };
}

export function attachSessionCookie(
  response: NextResponse,
  signedCookie: string,
  expiresAt: Date
): void {
  response.cookies.set(SESSION_COOKIE_NAME, signedCookie, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function resolveEffectivePlan(userId: string): Promise<{
  planId: string;
  planTier: "free" | "student_premium" | "professional_premium";
  planName: string;
  planExpiresAt: string | null;
  limits: PlanLimitsConfig;
}> {
  const db = await bootstrapDatabase();
  const now = new Date();

  const activeSubs = await db
    .select({
      subId: subscriptions.id,
      planId: subscriptions.planId,
      expiresAt: subscriptions.expiresAt,
      planName: subscriptionPlans.name,
      planTier: subscriptionPlans.tier,
      limits: subscriptionPlans.limits,
    })
    .from(subscriptions)
    .innerJoin(subscriptionPlans, eq(subscriptions.planId, subscriptionPlans.id))
    .where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, "active")))
    .orderBy(sql`${subscriptions.createdAt} DESC`)
    .limit(1);

  if (activeSubs.length > 0) {
    const active = activeSubs[0];
    if (active.expiresAt && active.expiresAt.getTime() <= now.getTime()) {
      await db
        .update(subscriptions)
        .set({ status: "expired", updatedAt: now })
        .where(eq(subscriptions.id, active.subId));
    } else {
      return {
        planId: active.planId,
        planTier: active.planTier as "free" | "student_premium" | "professional_premium",
        planName: active.planName,
        planExpiresAt: active.expiresAt ? active.expiresAt.toISOString() : null,
        limits: active.limits,
      };
    }
  }

  const [freePlan] = await db
    .select()
    .from(subscriptionPlans)
    .where(eq(subscriptionPlans.id, "free"))
    .limit(1);

  return {
    planId: "free",
    planTier: "free",
    planName: freePlan?.name ?? "Free",
    planExpiresAt: null,
    limits: freePlan?.limits ?? DEFAULT_FREE_LIMITS,
  };
}

export async function getSessionFromCookieValue(
  cookieValue: string | undefined
): Promise<AuthenticatedSession | null> {
  const rawToken = verifySessionCookie(cookieValue);
  if (!rawToken) return null;

  const db = await bootstrapDatabase();
  const tokenHash = sha256Hex(rawToken);
  const now = new Date();

  const rows = await db
    .select({
      sessionId: sessions.id,
      twoFactorVerified: sessions.twoFactorVerified,
      userId: users.id,
      role: users.role,
      fullName: users.fullName,
      displayName: users.displayName,
      email: users.email,
      emailVerifiedAt: users.emailVerifiedAt,
      phone: users.phone,
      phoneVerifiedAt: users.phoneVerifiedAt,
      city: users.city,
      ageRange: users.ageRange,
      roleStatus: users.roleStatus,
      fieldOrOccupation: users.fieldOrOccupation,
      status: users.status,
      twoFactorEnabled: users.twoFactorEnabled,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .limit(1);

  if (rows.length === 0) {
    return null;
  }

  const row = rows[0];
  if (row.status === "suspended") {
    return null;
  }

  const plan = await resolveEffectivePlan(row.userId);

  return {
    sessionId: row.sessionId,
    userId: row.userId,
    role: row.role as "user" | "owner",
    fullName: row.fullName,
    displayName: row.displayName,
    email: row.email,
    emailVerified: Boolean(row.emailVerifiedAt),
    phone: row.phone,
    phoneVerified: Boolean(row.phoneVerifiedAt),
    city: row.city,
    ageRange: row.ageRange,
    roleStatus: row.roleStatus as "student" | "graduate" | "professional",
    fieldOrOccupation: row.fieldOrOccupation,
    status: row.status as "active" | "suspended" | "pending_deletion",
    twoFactorEnabled: row.twoFactorEnabled,
    twoFactorVerified: row.twoFactorVerified,
    ...plan,
  };
}

export async function getCurrentSession(): Promise<AuthenticatedSession | null> {
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    return await getSessionFromCookieValue(rawCookie);
  } catch {
    return null;
  }
}

export async function getSessionFromRequest(
  req: Request
): Promise<AuthenticatedSession | null> {
  const cookieHeader = req.headers.get("cookie");
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";").map((part) => part.trim());
  for (const pair of pairs) {
    const eqIndex = pair.indexOf("=");
    if (eqIndex <= 0) continue;
    const name = pair.slice(0, eqIndex);
    if (name === SESSION_COOKIE_NAME) {
      const value = decodeURIComponent(pair.slice(eqIndex + 1));
      return await getSessionFromCookieValue(value);
    }
  }
  return null;
}

export async function revokeCurrentSession(cookieValue: string | undefined): Promise<void> {
  const rawToken = verifySessionCookie(cookieValue);
  if (!rawToken) return;
  const db = await bootstrapDatabase();
  await db.delete(sessions).where(eq(sessions.tokenHash, sha256Hex(rawToken)));
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  const db = await bootstrapDatabase();
  await db.delete(sessions).where(eq(sessions.userId, userId));
}
