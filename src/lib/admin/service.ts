import crypto from "node:crypto";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { bootstrapDatabase } from "@/db/bootstrap";
import {
  auditLogs,
  collegeEnquiries,
  eventBookings,
  eventChatMessages,
  eventChatReports,
  eventChatRooms,
  events,
  notifications,
  paymentTransactions,
  practiceSessions,
  subscriptionPlans,
  subscriptions,
  users,
  voiceAnalyses,
} from "@/db/schema";
import { ServiceValidationError } from "@/lib/auth/guards";
import { AuthServiceError } from "@/lib/auth/service";
import { AuthenticatedSession } from "@/lib/auth/session";
import { verifyTotpCode } from "@/lib/auth/totp";
import {
  createUserNotification,
  notifyPlatformOwner,
} from "@/lib/notifications/service";
import { recordAuditLog } from "@/lib/security/audit";
import {
  hashPassword,
  normalizeEmail,
  normalizePhoneNumber,
  verifyPassword,
} from "@/lib/security/crypto";

export async function getAdminOverviewSnapshot() {
  const db = await bootstrapDatabase();
  const now = new Date();
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const allUsers = await db
    .select({
      id: users.id,
      role: users.role,
      fullName: users.fullName,
      displayName: users.displayName,
      email: users.email,
      emailVerifiedAt: users.emailVerifiedAt,
      phone: users.phone,
      phoneVerifiedAt: users.phoneVerifiedAt,
      city: users.city,
      roleStatus: users.roleStatus,
      status: users.status,
      deletionRequestedAt: users.deletionRequestedAt,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt));

  const allSubs = await db.select().from(subscriptions);
  const allPlans = await db
    .select()
    .from(subscriptionPlans)
    .orderBy(subscriptionPlans.priceInr);
  const allPayments = await db
    .select()
    .from(paymentTransactions)
    .orderBy(desc(paymentTransactions.createdAt))
    .limit(100);

  const allEvents = await db.select().from(events).orderBy(desc(events.startAt));
  const allBookings = await db
    .select({
      id: eventBookings.id,
      eventId: eventBookings.eventId,
      userId: eventBookings.userId,
      status: eventBookings.status,
      bookedAt: eventBookings.bookedAt,
      userName: users.fullName,
      userDisplayName: users.displayName,
      userEmail: users.email,
      userPhone: users.phone,
    })
    .from(eventBookings)
    .innerJoin(users, eq(eventBookings.userId, users.id))
    .orderBy(desc(eventBookings.bookedAt));

  const ownerNotifs = await db
    .select()
    .from(notifications)
    .where(eq(notifications.audience, "owner"))
    .orderBy(desc(notifications.createdAt))
    .limit(50);

  const openReports = await db
    .select({
      id: eventChatReports.id,
      messageId: eventChatReports.messageId,
      roomId: eventChatReports.roomId,
      reason: eventChatReports.reason,
      status: eventChatReports.status,
      createdAt: eventChatReports.createdAt,
      messageBody: eventChatMessages.body,
      messageSenderId: eventChatMessages.senderId,
      messageSenderDisplayName: eventChatMessages.senderDisplayName,
    })
    .from(eventChatReports)
    .innerJoin(eventChatMessages, eq(eventChatReports.messageId, eventChatMessages.id))
    .orderBy(desc(eventChatReports.createdAt))
    .limit(50);

  const recentAudits = await db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(60);

  const enquiries = await db
    .select()
    .from(collegeEnquiries)
    .orderBy(desc(collegeEnquiries.createdAt))
    .limit(30);

  const [practiceCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(practiceSessions);
  const [voiceCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(voiceAnalyses);

  const nonOwnerUsers = allUsers.filter((u) => u.role !== "owner");
  const activeSubsByUser = new Map<string, (typeof allSubs)[number]>();
  for (const sub of allSubs) {
    if (
      sub.status === "active" &&
      (!sub.expiresAt || sub.expiresAt.getTime() > now.getTime())
    ) {
      activeSubsByUser.set(sub.userId, sub);
    }
  }

  const planById = new Map(allPlans.map((p) => [p.id, p]));
  let mrrInr = 0;
  for (const sub of activeSubsByUser.values()) {
    const p = planById.get(sub.planId);
    if (p && p.priceInr > 0) {
      mrrInr += p.priceInr;
    }
  }

  const verifiedPayments = allPayments.filter((p) => p.status === "verified");
  const failedPayments = allPayments.filter(
    (p) => p.status === "failed" || p.status === "rejected"
  );
  const pendingVerificationPayments = allPayments.filter(
    (p) => p.status === "pending_verification"
  );
  const totalRevenueInr = verifiedPayments.reduce((acc, p) => acc + p.amountInr, 0);

  const dailyReg = nonOwnerUsers.filter((u) => u.createdAt >= dayAgo).length;
  const weeklyReg = nonOwnerUsers.filter((u) => u.createdAt >= weekAgo).length;
  const monthlyReg = nonOwnerUsers.filter((u) => u.createdAt >= monthAgo).length;
  const activeUsersWeek = nonOwnerUsers.filter(
    (u) => u.lastLoginAt && u.lastLoginAt >= weekAgo
  ).length;

  const cancelledSubs = allSubs.filter((s) => s.status === "cancelled").length;

  const enrichedUsers = nonOwnerUsers.map((u) => {
    const activeSub = activeSubsByUser.get(u.id);
    const plan = activeSub ? planById.get(activeSub.planId) : undefined;
    const userBookings = allBookings.filter(
      (b) => b.userId === u.id && b.status === "confirmed"
    );
    return {
      ...u,
      membershipTier: plan?.name ?? "Free",
      planId: activeSub?.planId ?? "free",
      subscriptionStatus: activeSub?.status ?? "free",
      subscriptionExpiresAt: activeSub?.expiresAt ?? null,
      eventBookingsCount: userBookings.length,
    };
  });

  const userById = new Map(allUsers.map((u) => [u.id, u]));
  const enrichedPayments = allPayments.map((p) => {
    const payer = userById.get(p.userId);
    const plan = planById.get(p.planId);
    return {
      ...p,
      userName: payer?.fullName ?? "Unknown User",
      userEmail: payer?.email ?? null,
      planName: plan?.name ?? p.planId,
    };
  });

  return {
    metrics: {
      totalUsers: nonOwnerUsers.length,
      dailyRegistrations: dailyReg,
      weeklyRegistrations: weeklyReg,
      monthlyRegistrations: monthlyReg,
      activeUsers7d: activeUsersWeek,
      premiumSubscribers: activeSubsByUser.size,
      freeUsers: Math.max(0, nonOwnerUsers.length - activeSubsByUser.size),
      mrrInr,
      totalRevenueInr,
      successfulPayments: verifiedPayments.length,
      pendingVerificationPayments: pendingVerificationPayments.length,
      failedPayments: failedPayments.length,
      confirmedEventBookings: allBookings.filter((b) => b.status === "confirmed").length,
      waitlistedBookings: allBookings.filter((b) => b.status === "waitlisted").length,
      subscriptionCancellations: cancelledSubs,
      totalPracticeSessions: practiceCountRow?.count ?? 0,
      totalVoiceAnalyses: voiceCountRow?.count ?? 0,
    },
    users: enrichedUsers,
    payments: enrichedPayments,
    plans: allPlans,
    events: allEvents,
    eventBookings: allBookings,
    notifications: ownerNotifs,
    reports: openReports,
    auditLogs: recentAudits,
    collegeEnquiries: enquiries,
  };
}

export async function updatePlanByOwner(params: {
  ownerId: string;
  planId: string;
  name?: string;
  priceInr?: number;
  durationDays?: number;
  summary?: string;
  features?: string[];
  limits?: {
    dailyTextSessions: number;
    monthlyVoiceAnalyses: number;
    advancedVoiceAnalysis: boolean;
    proScenarios: boolean;
    proAnalytics: boolean;
    priorityEvents: boolean;
  };
  active?: boolean;
}) {
  const db = await bootstrapDatabase();
  const [existing] = await db
    .select()
    .from(subscriptionPlans)
    .where(eq(subscriptionPlans.id, params.planId))
    .limit(1);

  if (!existing) {
    throw new ServiceValidationError("Subscription plan not found.", 404);
  }

  const [updated] = await db
    .update(subscriptionPlans)
    .set({
      ...(params.name !== undefined ? { name: params.name.trim() } : {}),
      ...(params.priceInr !== undefined ? { priceInr: params.priceInr } : {}),
      ...(params.durationDays !== undefined ? { durationDays: params.durationDays } : {}),
      ...(params.summary !== undefined ? { summary: params.summary.trim() } : {}),
      ...(params.features !== undefined ? { features: params.features } : {}),
      ...(params.limits !== undefined ? { limits: params.limits } : {}),
      ...(params.active !== undefined ? { active: params.active } : {}),
      updatedAt: new Date(),
    })
    .where(eq(subscriptionPlans.id, params.planId))
    .returning();

  await recordAuditLog({
    actorUserId: params.ownerId,
    actorRole: "owner",
    action: "OWNER_PLAN_UPDATED",
    targetType: "plan",
    targetId: params.planId,
    metadata: { priceInr: updated.priceInr, durationDays: updated.durationDays },
  });

  return updated;
}

export async function createOrUpdateEventByOwner(params: {
  ownerId: string;
  id?: string;
  title: string;
  description: string;
  category: string;
  eventType: "meetup" | "workshop" | "cohort";
  format: "in_person" | "online" | "hybrid";
  city: string;
  locality: string;
  venueAddress: string;
  latitude: number;
  longitude: number;
  hostName: string;
  skillFocus: string;
  startAt: string;
  endAt: string;
  dateLabel: string;
  timeLabel: string;
  capacity: number;
  priceInr: number;
  announcement?: string | null;
  vrNote?: string | null;
}) {
  const db = await bootstrapDatabase();
  const now = new Date();
  const eventId = params.id?.trim() || `evt-${crypto.randomUUID().slice(0, 8)}`;

  const [existing] = await db
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);

  if (existing) {
    if (params.capacity < existing.bookedCount) {
      throw new ServiceValidationError(
        `Capacity cannot be lowered below current confirmed bookings (${existing.bookedCount}).`,
        400
      );
    }

    const [updated] = await db
      .update(events)
      .set({
        title: params.title.trim(),
        description: params.description.trim(),
        category: params.category.trim(),
        eventType: params.eventType,
        format: params.format,
        city: params.city.trim(),
        locality: params.locality.trim(),
        venueAddress: params.venueAddress.trim(),
        latitude: params.latitude,
        longitude: params.longitude,
        hostName: params.hostName.trim(),
        skillFocus: params.skillFocus.trim(),
        startAt: new Date(params.startAt),
        endAt: new Date(params.endAt),
        dateLabel: params.dateLabel.trim(),
        timeLabel: params.timeLabel.trim(),
        capacity: params.capacity,
        priceInr: params.priceInr,
        announcement: params.announcement?.trim() || null,
        vrNote: params.vrNote?.trim() || null,
        updatedAt: now,
      })
      .where(eq(events.id, eventId))
      .returning();

    await recordAuditLog({
      actorUserId: params.ownerId,
      actorRole: "owner",
      action: "OWNER_EVENT_UPDATED",
      targetType: "event",
      targetId: eventId,
    });

    return updated;
  }

  const [created] = await db
    .insert(events)
    .values({
      id: eventId,
      title: params.title.trim(),
      description: params.description.trim(),
      category: params.category.trim(),
      eventType: params.eventType,
      format: params.format,
      city: params.city.trim(),
      locality: params.locality.trim(),
      venueAddress: params.venueAddress.trim(),
      latitude: params.latitude,
      longitude: params.longitude,
      hostName: params.hostName.trim(),
      skillFocus: params.skillFocus.trim(),
      startAt: new Date(params.startAt),
      endAt: new Date(params.endAt),
      dateLabel: params.dateLabel.trim(),
      timeLabel: params.timeLabel.trim(),
      capacity: params.capacity,
      bookedCount: 0,
      priceInr: params.priceInr,
      status: "upcoming",
      announcement: params.announcement?.trim() || null,
      vrNote: params.vrNote?.trim() || null,
      createdBy: params.ownerId,
    })
    .returning();

  // Auto-create single shared group chat room for the new event
  await db
    .insert(eventChatRooms)
    .values({
      id: `room-${eventId}`,
      eventId,
      title: `${created.title} (${created.dateLabel})`,
    })
    .onConflictDoNothing({ target: eventChatRooms.eventId });

  await recordAuditLog({
    actorUserId: params.ownerId,
    actorRole: "owner",
    action: "OWNER_EVENT_CREATED",
    targetType: "event",
    targetId: eventId,
  });

  return created;
}

export async function cancelEventByOwner(params: {
  ownerId: string;
  eventId: string;
  reason?: string;
}) {
  const db = await bootstrapDatabase();
  const now = new Date();
  const [evt] = await db.select().from(events).where(eq(events.id, params.eventId)).limit(1);
  if (!evt) throw new ServiceValidationError("Event not found.", 404);

  await db
    .update(events)
    .set({
      status: "cancelled",
      announcement: params.reason?.trim() || "This event has been cancelled by the organiser.",
      updatedAt: now,
    })
    .where(eq(events.id, evt.id));

  const affectedBookings = await db
    .select({ userId: eventBookings.userId })
    .from(eventBookings)
    .where(
      and(
        eq(eventBookings.eventId, evt.id),
        ne(eventBookings.status, "cancelled")
      )
    );

  for (const row of affectedBookings) {
    await createUserNotification({
      userId: row.userId,
      category: "event",
      title: `Event cancelled: ${evt.title}`,
      body:
        params.reason?.trim() ||
        `${evt.title} scheduled for ${evt.dateLabel} has been cancelled by the organiser.`,
      linkHref: "/app/events",
      sendEmail: true,
    });
  }

  await recordAuditLog({
    actorUserId: params.ownerId,
    actorRole: "owner",
    action: "OWNER_EVENT_CANCELLED",
    targetType: "event",
    targetId: evt.id,
  });

  return { cancelled: true, notifiedParticipants: affectedBookings.length };
}

export async function updateOwnerAccountCredentials(params: {
  session: AuthenticatedSession;
  currentPassword: string;
  twoFactorCode: string;
  newEmail?: string;
  newPhone?: string;
  newPassword?: string;
  confirmPassword?: string;
}) {
  if (params.session.role !== "owner") {
    throw new AuthServiceError("Forbidden.", 403, "FORBIDDEN");
  }
  const db = await bootstrapDatabase();
  const [owner] = await db
    .select()
    .from(users)
    .where(eq(users.id, params.session.userId))
    .limit(1);

  if (!owner) throw new AuthServiceError("Owner account not found.", 404);

  const validPw = await verifyPassword(params.currentPassword, owner.passwordHash);
  if (!validPw) {
    throw new AuthServiceError("Current owner password is incorrect.", 401, "INVALID_PASSWORD");
  }

  if (!owner.twoFactorEnabled || !owner.twoFactorSecretEnc) {
    throw new AuthServiceError("Owner 2FA must be active first.", 403, "OWNER_2FA_REQUIRED");
  }
  if (!verifyTotpCode(owner.twoFactorSecretEnc, params.twoFactorCode)) {
    throw new AuthServiceError("Invalid two-factor authentication code.", 401, "INVALID_2FA");
  }

  const updates: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };
  if (params.newEmail?.trim()) {
    updates.email = normalizeEmail(params.newEmail);
    updates.emailVerifiedAt = new Date();
  }
  if (params.newPhone?.trim()) {
    updates.phone = normalizePhoneNumber(params.newPhone);
    updates.phoneVerifiedAt = new Date();
  }
  if (params.newPassword) {
    if (params.newPassword !== params.confirmPassword) {
      throw new AuthServiceError("New passwords do not match.", 400);
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}$/.test(params.newPassword)) {
      throw new AuthServiceError(
        "Owner password must be >= 12 chars with upper, lower, digit, and special character.",
        400
      );
    }
    updates.passwordHash = await hashPassword(params.newPassword);
  }

  await db.update(users).set(updates).where(eq(users.id, owner.id));

  await notifyPlatformOwner({
    category: "security",
    title: "Owner credentials updated",
    body: "Owner email, phone, or password was updated after password + 2FA confirmation.",
  });

  await recordAuditLog({
    actorUserId: owner.id,
    actorRole: "owner",
    action: "OWNER_CREDENTIALS_UPDATED",
  });

  return { updated: true };
}
