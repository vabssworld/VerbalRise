import { desc, eq } from "drizzle-orm";
import { bootstrapDatabase } from "@/db/bootstrap";
import {
  eventBookings,
  events,
  missionCompletions,
  onboardingPlans,
  paymentTransactions,
  practiceSessions,
  subscriptions,
  userPreferences,
  users,
  voiceAnalyses,
} from "@/db/schema";
import { ServiceValidationError } from "@/lib/auth/guards";
import {
  AuthServiceError,
  issueVerificationChallenge,
  verifyChallengeToken,
} from "@/lib/auth/service";
import {
  AuthenticatedSession,
  revokeAllUserSessions,
} from "@/lib/auth/session";
import {
  createUserNotification,
  notifyPlatformOwner,
} from "@/lib/notifications/service";
import { generatePersonalizedPlan } from "@/lib/plan/generator";
import { recordAuditLog } from "@/lib/security/audit";
import {
  deriveSafeDisplayName,
  hashPassword,
  normalizeEmail,
  normalizePhoneNumber,
  verifyPassword,
} from "@/lib/security/crypto";
import { OnboardingAnswers } from "@/types/verbalrise";

export async function getUserSettingsSnapshot(userId: string) {
  const db = await bootstrapDatabase();

  const [userRow] = await db
    .select({
      id: users.id,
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
      deletionRequestedAt: users.deletionRequestedAt,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!userRow) {
    throw new ServiceValidationError("User account not found.", 404, "USER_NOT_FOUND");
  }

  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);

  const [onboarding] = await db
    .select()
    .from(onboardingPlans)
    .where(eq(onboardingPlans.userId, userId))
    .limit(1);

  const subHistory = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .orderBy(desc(subscriptions.createdAt))
    .limit(10);

  const paymentHistory = await db
    .select()
    .from(paymentTransactions)
    .where(eq(paymentTransactions.userId, userId))
    .orderBy(desc(paymentTransactions.createdAt))
    .limit(20);

  return {
    profile: userRow,
    preferences: prefs ?? null,
    onboarding: onboarding ?? null,
    subscriptions: subHistory,
    payments: paymentHistory,
  };
}

export async function updateUserSettings(
  session: AuthenticatedSession,
  input: {
    fullName?: string;
    city?: string;
    ageRange?: string;
    roleStatus?: "student" | "graduate" | "professional";
    fieldOrOccupation?: string | null;
    goals?: OnboardingAnswers["goals"];
    preferences?: Partial<{
      dailyMinutesTarget: number;
      dailyReminderEnabled: boolean;
      emailNotificationsEnabled: boolean;
      eventRemindersEnabled: boolean;
      chatNotificationsEnabled: boolean;
      marketingEmailsEnabled: boolean;
      voiceConsentGranted: boolean;
      voiceRetentionDays: number;
      shareDisplayNameInCohorts: boolean;
    }>;
  },
  ipAddress?: string | null
) {
  const db = await bootstrapDatabase();
  const now = new Date();

  const userUpdates: Partial<typeof users.$inferInsert> = {
    updatedAt: now,
  };

  if (input.fullName !== undefined) {
    const trimmed = input.fullName.trim();
    if (trimmed.length < 2) {
      throw new ServiceValidationError("Name must be at least 2 characters.", 400);
    }
    userUpdates.fullName = trimmed;
    userUpdates.displayName = deriveSafeDisplayName(trimmed);
  }
  if (input.city !== undefined) userUpdates.city = input.city.trim() || "Bengaluru";
  if (input.ageRange !== undefined) userUpdates.ageRange = input.ageRange.trim();
  if (input.roleStatus !== undefined) userUpdates.roleStatus = input.roleStatus;
  if (input.fieldOrOccupation !== undefined) {
    userUpdates.fieldOrOccupation = input.fieldOrOccupation?.trim() || null;
  }

  await db.update(users).set(userUpdates).where(eq(users.id, session.userId));

  if (input.preferences) {
    const p = input.preferences;
    await db
      .insert(userPreferences)
      .values({
        userId: session.userId,
        dailyMinutesTarget: p.dailyMinutesTarget ?? 15,
        dailyReminderEnabled: p.dailyReminderEnabled ?? true,
        emailNotificationsEnabled: p.emailNotificationsEnabled ?? true,
        eventRemindersEnabled: p.eventRemindersEnabled ?? true,
        chatNotificationsEnabled: p.chatNotificationsEnabled ?? true,
        marketingEmailsEnabled: p.marketingEmailsEnabled ?? false,
        voiceConsentGranted: p.voiceConsentGranted ?? false,
        voiceConsentAt: p.voiceConsentGranted ? now : null,
        voiceRetentionDays: p.voiceRetentionDays ?? 30,
        shareDisplayNameInCohorts: p.shareDisplayNameInCohorts ?? true,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: {
          ...(p.dailyMinutesTarget !== undefined
            ? { dailyMinutesTarget: p.dailyMinutesTarget }
            : {}),
          ...(p.dailyReminderEnabled !== undefined
            ? { dailyReminderEnabled: p.dailyReminderEnabled }
            : {}),
          ...(p.emailNotificationsEnabled !== undefined
            ? { emailNotificationsEnabled: p.emailNotificationsEnabled }
            : {}),
          ...(p.eventRemindersEnabled !== undefined
            ? { eventRemindersEnabled: p.eventRemindersEnabled }
            : {}),
          ...(p.chatNotificationsEnabled !== undefined
            ? { chatNotificationsEnabled: p.chatNotificationsEnabled }
            : {}),
          ...(p.marketingEmailsEnabled !== undefined
            ? { marketingEmailsEnabled: p.marketingEmailsEnabled }
            : {}),
          ...(p.voiceConsentGranted !== undefined
            ? {
                voiceConsentGranted: p.voiceConsentGranted,
                voiceConsentAt: p.voiceConsentGranted ? now : null,
              }
            : {}),
          ...(p.voiceRetentionDays !== undefined
            ? { voiceRetentionDays: p.voiceRetentionDays }
            : {}),
          ...(p.shareDisplayNameInCohorts !== undefined
            ? { shareDisplayNameInCohorts: p.shareDisplayNameInCohorts }
            : {}),
          updatedAt: now,
        },
      });
  }

  if (input.goals && input.goals.length > 0) {
    const [existingPlanRow] = await db
      .select()
      .from(onboardingPlans)
      .where(eq(onboardingPlans.userId, session.userId))
      .limit(1);

    if (existingPlanRow) {
      const prevAnswers = existingPlanRow.onboardingAnswers as unknown as OnboardingAnswers;
      const updatedAnswers: OnboardingAnswers = {
        ...prevAnswers,
        name: userUpdates.fullName ?? prevAnswers.name,
        city: userUpdates.city ?? prevAnswers.city,
        goals: input.goals,
        dailyMinutes:
          (input.preferences?.dailyMinutesTarget as OnboardingAnswers["dailyMinutes"]) ??
          prevAnswers.dailyMinutes,
      };
      const updatedPlan = generatePersonalizedPlan(updatedAnswers);
      await db
        .update(onboardingPlans)
        .set({
          onboardingAnswers: updatedAnswers as unknown as Record<string, unknown>,
          growthPlan: updatedPlan as unknown as Record<string, unknown>,
          updatedAt: now,
        })
        .where(eq(onboardingPlans.userId, session.userId));
    }
  }

  await recordAuditLog({
    actorUserId: session.userId,
    actorRole: session.role,
    action: "USER_SETTINGS_UPDATED",
    ipAddress: ipAddress ?? null,
  });

  return await getUserSettingsSnapshot(session.userId);
}

export async function requestEmailOrPhoneChange(
  session: AuthenticatedSession,
  input: {
    type: "email" | "phone";
    newValue: string;
    currentPassword: string;
  }
) {
  const db = await bootstrapDatabase();
  const [userRow] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (!userRow) {
    throw new AuthServiceError("Account not found.", 404);
  }

  const ok = await verifyPassword(input.currentPassword, userRow.passwordHash);
  if (!ok) {
    throw new AuthServiceError("Current password is incorrect.", 401, "INVALID_PASSWORD");
  }

  if (input.type === "email") {
    const newEmail = normalizeEmail(input.newValue);
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, newEmail))
      .limit(1);
    if (existing && existing.id !== session.userId) {
      throw new AuthServiceError("Email address is already in use.", 409, "DUPLICATE_EMAIL");
    }
    const challenge = await issueVerificationChallenge({
      userId: session.userId,
      purpose: "email_change",
      target: newEmail,
    });
    return {
      target: newEmail,
      deliveryStatus: challenge.deliveryStatus,
      devPreviewCode: challenge.devPreviewCode,
    };
  }

  const newPhone = normalizePhoneNumber(input.newValue);
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.phone, newPhone))
    .limit(1);
  if (existing && existing.id !== session.userId) {
    throw new AuthServiceError("Mobile number is already in use.", 409, "DUPLICATE_PHONE");
  }
  const challenge = await issueVerificationChallenge({
    userId: session.userId,
    purpose: "phone_change",
    target: newPhone,
  });
  return {
    target: newPhone,
    deliveryStatus: challenge.deliveryStatus,
    devPreviewCode: challenge.devPreviewCode,
  };
}

export async function confirmEmailOrPhoneChange(
  session: AuthenticatedSession,
  input: {
    type: "email" | "phone";
    newValue: string;
    otp: string;
  },
  ipAddress?: string | null
) {
  return await verifyChallengeToken({
    purpose: input.type === "email" ? "email_change" : "phone_change",
    target: input.newValue,
    otp: input.otp,
    expectedUserId: session.userId,
    ipAddress,
  });
}

export async function changeUserPassword(
  session: AuthenticatedSession,
  input: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
    twoFactorCode?: string;
  },
  ipAddress?: string | null
) {
  if (input.newPassword !== input.confirmPassword) {
    throw new AuthServiceError("Passwords do not match.", 400, "PASSWORD_MISMATCH");
  }
  if (!/^(?=.*[A-Za-z])(?=.*\d).{8,128}$/.test(input.newPassword)) {
    throw new AuthServiceError(
      "New password must be >= 8 characters with letters and numbers.",
      400,
      "WEAK_PASSWORD"
    );
  }

  const db = await bootstrapDatabase();
  const [userRow] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (!userRow) throw new AuthServiceError("Account not found.", 404);
  const valid = await verifyPassword(input.currentPassword, userRow.passwordHash);
  if (!valid) {
    throw new AuthServiceError("Current password is incorrect.", 401, "INVALID_PASSWORD");
  }

  if (userRow.role === "owner" && userRow.twoFactorEnabled) {
    if (!input.twoFactorCode || !userRow.twoFactorSecretEnc) {
      throw new AuthServiceError("Owner 2FA code required to update credentials.", 403, "OWNER_2FA_REQUIRED");
    }
    const { verifyTotpCode } = await import("@/lib/auth/totp");
    if (!verifyTotpCode(userRow.twoFactorSecretEnc, input.twoFactorCode)) {
      throw new AuthServiceError("Invalid 2FA code.", 401, "INVALID_2FA");
    }
  }

  await db
    .update(users)
    .set({ passwordHash: await hashPassword(input.newPassword), updatedAt: new Date() })
    .where(eq(users.id, session.userId));

  await revokeAllUserSessions(session.userId);

  await createUserNotification({
    userId: session.userId,
    category: "security",
    title: "Account password updated",
    body: "Your password was updated and all sessions were signed out.",
    sendEmail: true,
  });

  await recordAuditLog({
    actorUserId: session.userId,
    actorRole: session.role,
    action: "USER_PASSWORD_CHANGED",
    ipAddress: ipAddress ?? null,
  });
}

export async function requestUserAccountDeletion(
  session: AuthenticatedSession,
  input: { currentPassword: string; reason?: string },
  ipAddress?: string | null
) {
  if (session.role === "owner") {
    throw new ServiceValidationError(
      "Owner account cannot request self-deletion via settings.",
      400,
      "OWNER_DELETE_BLOCKED"
    );
  }
  const db = await bootstrapDatabase();
  const [userRow] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (!userRow) throw new AuthServiceError("User not found.", 404);
  const valid = await verifyPassword(input.currentPassword, userRow.passwordHash);
  if (!valid) {
    throw new AuthServiceError("Password confirmation failed.", 401, "INVALID_PASSWORD");
  }

  const now = new Date();
  await db
    .update(users)
    .set({
      status: "pending_deletion",
      deletionRequestedAt: now,
      deletionReason: input.reason?.trim() || "User requested account deletion",
      updatedAt: now,
    })
    .where(eq(users.id, session.userId));

  await recordAuditLog({
    actorUserId: session.userId,
    action: "ACCOUNT_DELETION_REQUESTED",
    ipAddress: ipAddress ?? null,
  });

  await notifyPlatformOwner({
    category: "security",
    title: `Account deletion requested by ${session.displayName}`,
    body: `User ${session.userId} requested account deletion.`,
    linkHref: "/admin?tab=users",
  });

  await createUserNotification({
    userId: session.userId,
    category: "security",
    title: "Account deletion request received",
    body: "Your data deletion request has been logged. You may contact support or sign out immediately.",
    sendEmail: true,
  });
}

export async function exportUserPersonalData(userId: string) {
  const db = await bootstrapDatabase();
  const [profile] = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      displayName: users.displayName,
      email: users.email,
      phone: users.phone,
      city: users.city,
      ageRange: users.ageRange,
      roleStatus: users.roleStatus,
      fieldOrOccupation: users.fieldOrOccupation,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const [plan] = await db
    .select()
    .from(onboardingPlans)
    .where(eq(onboardingPlans.userId, userId))
    .limit(1);

  const sessionsList = await db
    .select()
    .from(practiceSessions)
    .where(eq(practiceSessions.userId, userId));

  const voices = await db
    .select()
    .from(voiceAnalyses)
    .where(eq(voiceAnalyses.userId, userId));

  const missions = await db
    .select()
    .from(missionCompletions)
    .where(eq(missionCompletions.userId, userId));

  const bookings = await db
    .select({
      id: eventBookings.id,
      status: eventBookings.status,
      bookedAt: eventBookings.bookedAt,
      eventTitle: events.title,
      eventDate: events.dateLabel,
      city: events.city,
    })
    .from(eventBookings)
    .innerJoin(events, eq(eventBookings.eventId, events.id))
    .where(eq(eventBookings.userId, userId));

  const payments = await db
    .select()
    .from(paymentTransactions)
    .where(eq(paymentTransactions.userId, userId));

  return {
    exportedAt: new Date().toISOString(),
    profile,
    onboardingPlan: plan ?? null,
    practiceSessions: sessionsList,
    voiceAnalyses: voices.map((v) => ({
      ...v,
      audioBlobPathname: v.audioBlobPathname ? "[private-blob-retained]" : null,
    })),
    missionCompletions: missions,
    eventBookings: bookings,
    payments,
  };
}
