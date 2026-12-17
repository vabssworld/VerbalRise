import crypto from "node:crypto";
import { and, eq, gt, isNull, or } from "drizzle-orm";
import { bootstrapDatabase } from "@/db/bootstrap";
import {
  sessions,
  userPreferences,
  users,
  verificationTokens,
} from "@/db/schema";
import {
  AuthenticatedSession,
  createUserSession,
  revokeAllUserSessions,
} from "@/lib/auth/session";
import { generateOwnerTotpEnrollment, verifyTotpCode } from "@/lib/auth/totp";
import {
  createUserNotification,
  notifyPlatformOwner,
  sendSmsOtpMessage,
  sendTransactionalEmail,
} from "@/lib/notifications/service";
import { recordAuditLog } from "@/lib/security/audit";
import {
  deriveSafeDisplayName,
  generateNumericOtp,
  generateOpaqueToken,
  hashPassword,
  normalizeEmail,
  normalizePhoneNumber,
  sha256Hex,
  timingSafeEqualString,
  verifyPassword,
} from "@/lib/security/crypto";

export class AuthServiceError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(message: string, status = 400, code = "AUTH_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function getAppBaseUrl(): string {
  return (
    process.env.APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
  );
}

function shouldExposeDevPreview(): boolean {
  return (
    process.env.VITEST === "true" ||
    process.env.NODE_ENV === "development" ||
    process.env.ALLOW_DEV_OTP_PREVIEW === "true"
  );
}

export async function issueVerificationChallenge(params: {
  userId: string;
  purpose: "email_verify" | "phone_verify" | "password_reset" | "email_change" | "phone_change";
  target: string;
  ttlMinutes?: number;
}): Promise<{
  deliveryStatus: "sent" | "skipped_unconfigured" | "failed";
  devPreviewCode?: string;
  devPreviewLink?: string;
  rawCode: string;
  rawLinkToken: string;
}> {
  const db = await bootstrapDatabase();
  const ttl = params.ttlMinutes ?? 15;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttl * 60 * 1000);

  // Invalidate older active tokens for the same user + purpose
  await db
    .update(verificationTokens)
    .set({ consumedAt: now })
    .where(
      and(
        eq(verificationTokens.userId, params.userId),
        eq(verificationTokens.purpose, params.purpose),
        isNull(verificationTokens.consumedAt)
      )
    );

  const rawCode = generateNumericOtp(6);
  const rawLinkToken = generateOpaqueToken(24);

  await db.insert(verificationTokens).values({
    id: crypto.randomUUID(),
    userId: params.userId,
    purpose: params.purpose,
    target: params.target,
    codeHash: sha256Hex(rawCode),
    linkTokenHash: sha256Hex(rawLinkToken),
    expiresAt,
  });

  if (
    params.purpose === "email_verify" ||
    params.purpose === "email_change" ||
    params.purpose === "password_reset"
  ) {
    const verifyUrl = `${getAppBaseUrl()}/auth/verify?purpose=${encodeURIComponent(params.purpose)}&token=${encodeURIComponent(rawLinkToken)}`;
    const subjectMap = {
      email_verify: "Verify your VerbalRise email address",
      email_change: "Confirm your new VerbalRise email address",
      password_reset: "Reset your VerbalRise password",
    };
    const emailRes = await sendTransactionalEmail({
      to: params.target,
      subject: subjectMap[params.purpose],
      text: `Your VerbalRise verification code is: ${rawCode}\nIt expires in ${ttl} minutes.\n\nOr open this link: ${verifyUrl}`,
      html: `<div style="font-family:Inter,Arial,sans-serif;color:#122138;"><h2>${subjectMap[params.purpose]}</h2><p>Your 6-digit verification code:</p><p style="font-size:28px;font-weight:700;letter-spacing:4px;color:#1C6E7D;">${rawCode}</p><p>Expires in ${ttl} minutes. You can also verify directly via this button:</p><p><a href="${verifyUrl}" style="display:inline-block;padding:10px 18px;background:#E46036;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">Verify Now</a></p></div>`,
    });

    return {
      deliveryStatus: emailRes.status,
      devPreviewCode:
        emailRes.status !== "sent" && shouldExposeDevPreview() ? rawCode : undefined,
      devPreviewLink:
        emailRes.status !== "sent" && shouldExposeDevPreview() ? verifyUrl : undefined,
      rawCode,
      rawLinkToken,
    };
  }

  const smsRes = await sendSmsOtpMessage({
    toPhone: params.target,
    message: `VerbalRise verification OTP: ${rawCode}. Valid for ${ttl} minutes. Do not share this code.`,
  });

  return {
    deliveryStatus: smsRes.status,
    devPreviewCode:
      smsRes.status !== "sent" && shouldExposeDevPreview() ? rawCode : undefined,
    rawCode,
    rawLinkToken,
  };
}

export async function registerUserAccount(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
  acceptPrivacy: boolean;
  city?: string;
  ageRange?: string;
  roleStatus?: "student" | "graduate" | "professional";
  fieldOrOccupation?: string;
  ipAddress?: string | null;
}) {
  if (input.password !== input.confirmPassword) {
    throw new AuthServiceError("Password and confirm password do not match.", 400, "PASSWORD_MISMATCH");
  }
  if (!input.acceptTerms || !input.acceptPrivacy) {
    throw new AuthServiceError(
      "You must accept the Terms of Service and Privacy Policy to register.",
      400,
      "CONSENT_REQUIRED"
    );
  }
  if (!/^(?=.*[A-Za-z])(?=.*\d).{8,128}$/.test(input.password)) {
    throw new AuthServiceError(
      "Password must be at least 8 characters and include both a letter and a number.",
      400,
      "WEAK_PASSWORD"
    );
  }

  const email = normalizeEmail(input.email);
  let phone: string;
  try {
    phone = normalizePhoneNumber(input.phone);
  } catch (err) {
    throw new AuthServiceError(
      err instanceof Error ? err.message : "Invalid phone number.",
      400,
      "INVALID_PHONE"
    );
  }

  const db = await bootstrapDatabase();
  const existing = await db
    .select({
      id: users.id,
      email: users.email,
      phone: users.phone,
      emailVerifiedAt: users.emailVerifiedAt,
      phoneVerifiedAt: users.phoneVerifiedAt,
    })
    .from(users)
    .where(or(eq(users.email, email), eq(users.phone, phone)))
    .limit(2);

  if (existing.length > 0) {
    const verifiedMatch = existing.some(
      (u) =>
        (u.email === email && u.emailVerifiedAt) ||
        (u.phone === phone && u.phoneVerifiedAt)
    );
    if (verifiedMatch) {
      throw new AuthServiceError(
        "An account with this verified email or mobile number already exists. Please sign in.",
        409,
        "DUPLICATE_VERIFIED_ACCOUNT"
      );
    }
    throw new AuthServiceError(
      "An account with this email or mobile number already exists. Sign in or request a new verification OTP.",
      409,
      "DUPLICATE_ACCOUNT"
    );
  }

  const now = new Date();
  const userId = crypto.randomUUID();
  const passwordHash = await hashPassword(input.password);
  const fullName = input.fullName.trim();
  const displayName = deriveSafeDisplayName(fullName);

  await db.insert(users).values({
    id: userId,
    role: "user",
    fullName,
    displayName,
    email,
    phone,
    passwordHash,
    termsAcceptedAt: now,
    privacyAcceptedAt: now,
    city: input.city?.trim() || "Bengaluru",
    ageRange: input.ageRange?.trim() || "18-24",
    roleStatus: input.roleStatus ?? "student",
    fieldOrOccupation: input.fieldOrOccupation?.trim() || null,
    status: "active",
  });

  await db.insert(userPreferences).values({ userId });

  const emailChallenge = await issueVerificationChallenge({
    userId,
    purpose: "email_verify",
    target: email,
  });

  const phoneChallenge = await issueVerificationChallenge({
    userId,
    purpose: "phone_verify",
    target: phone,
  });

  await recordAuditLog({
    actorUserId: userId,
    actorRole: "user",
    action: "USER_REGISTERED",
    targetType: "user",
    targetId: userId,
    ipAddress: input.ipAddress ?? null,
    metadata: { city: input.city ?? "Bengaluru", roleStatus: input.roleStatus ?? "student" },
  });

  await createUserNotification({
    userId,
    category: "verification",
    title: "Complete your account verification",
    body: "Verify your email (and mobile OTP where configured) to unlock all VerbalRise practice and event features.",
    linkHref: "/auth/verify",
  });

  await notifyPlatformOwner({
    category: "verification",
    title: `New user registration: ${displayName}`,
    body: `New member registered from ${input.city?.trim() || "India"} (${input.roleStatus ?? "student"}). Email delivery: ${emailChallenge.deliveryStatus}.`,
    linkHref: "/admin?tab=users",
  });

  return {
    userId,
    email,
    phone,
    emailDelivery: emailChallenge.deliveryStatus,
    smsDelivery: phoneChallenge.deliveryStatus,
    devEmailOtp: emailChallenge.devPreviewCode,
    devEmailLink: emailChallenge.devPreviewLink,
    devPhoneOtp: phoneChallenge.devPreviewCode,
  };
}

export async function verifyChallengeToken(input: {
  purpose: "email_verify" | "phone_verify" | "email_change" | "phone_change";
  target?: string;
  otp?: string;
  linkToken?: string;
  expectedUserId?: string;
  ipAddress?: string | null;
}): Promise<{ userId: string; verifiedTarget: string }> {
  const db = await bootstrapDatabase();
  const now = new Date();

  let matchedRow: (typeof verificationTokens.$inferSelect) | undefined;

  if (input.linkToken) {
    const linkHash = sha256Hex(input.linkToken.trim());
    const rows = await db
      .select()
      .from(verificationTokens)
      .where(
        and(
          eq(verificationTokens.purpose, input.purpose),
          eq(verificationTokens.linkTokenHash, linkHash),
          isNull(verificationTokens.consumedAt),
          gt(verificationTokens.expiresAt, now)
        )
      )
      .limit(1);
    matchedRow = rows[0];
  } else if (input.otp && input.target) {
    const normalizedTarget =
      input.purpose === "email_verify" || input.purpose === "email_change"
        ? normalizeEmail(input.target)
        : normalizePhoneNumber(input.target);

    const rows = await db
      .select()
      .from(verificationTokens)
      .where(
        and(
          eq(verificationTokens.purpose, input.purpose),
          eq(verificationTokens.target, normalizedTarget),
          isNull(verificationTokens.consumedAt),
          gt(verificationTokens.expiresAt, now)
        )
      )
      .limit(1);

    const candidate = rows[0];
    if (!candidate) {
      throw new AuthServiceError("Invalid or expired verification code.", 400, "INVALID_OTP");
    }

    if (candidate.attempts >= candidate.maxAttempts) {
      throw new AuthServiceError(
        "Too many verification attempts. Please request a fresh code.",
        429,
        "OTP_ATTEMPTS_EXCEEDED"
      );
    }

    const codeHash = sha256Hex(input.otp.trim());
    if (!timingSafeEqualString(candidate.codeHash, codeHash)) {
      await db
        .update(verificationTokens)
        .set({ attempts: candidate.attempts + 1 })
        .where(eq(verificationTokens.id, candidate.id));
      throw new AuthServiceError("Incorrect verification code.", 400, "INVALID_OTP");
    }

    matchedRow = candidate;
  } else {
    throw new AuthServiceError("Verification code or token is required.", 400, "MISSING_TOKEN");
  }

  if (!matchedRow || !matchedRow.userId) {
    throw new AuthServiceError("Verification link is invalid or expired.", 400, "INVALID_TOKEN");
  }

  if (input.expectedUserId && matchedRow.userId !== input.expectedUserId) {
    throw new AuthServiceError("You cannot verify another user's token.", 403, "FORBIDDEN");
  }

  if (input.purpose === "email_change") {
    const [dupe] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, matchedRow.target))
      .limit(1);
    if (dupe && dupe.id !== matchedRow.userId) {
      throw new AuthServiceError("That email address is already registered.", 409, "DUPLICATE_EMAIL");
    }
    await db
      .update(users)
      .set({ email: matchedRow.target, emailVerifiedAt: now, updatedAt: now })
      .where(eq(users.id, matchedRow.userId));
  } else if (input.purpose === "phone_change") {
    const [dupe] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.phone, matchedRow.target))
      .limit(1);
    if (dupe && dupe.id !== matchedRow.userId) {
      throw new AuthServiceError("That mobile number is already registered.", 409, "DUPLICATE_PHONE");
    }
    await db
      .update(users)
      .set({ phone: matchedRow.target, phoneVerifiedAt: now, updatedAt: now })
      .where(eq(users.id, matchedRow.userId));
  } else if (input.purpose === "email_verify") {
    await db
      .update(users)
      .set({ emailVerifiedAt: now, updatedAt: now })
      .where(eq(users.id, matchedRow.userId));
  } else if (input.purpose === "phone_verify") {
    await db
      .update(users)
      .set({ phoneVerifiedAt: now, updatedAt: now })
      .where(eq(users.id, matchedRow.userId));
  }

  await db
    .update(verificationTokens)
    .set({ consumedAt: now })
    .where(eq(verificationTokens.id, matchedRow.id));

  await recordAuditLog({
    actorUserId: matchedRow.userId,
    action: `VERIFICATION_${input.purpose.toUpperCase()}`,
    targetType: "user",
    targetId: matchedRow.userId,
    ipAddress: input.ipAddress ?? null,
  });

  return {
    userId: matchedRow.userId,
    verifiedTarget: matchedRow.target,
  };
}

export async function authenticateWithPassword(input: {
  identifier: string;
  password: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  const rawId = input.identifier.trim();
  const isEmail = rawId.includes("@");
  const normalizedId = isEmail ? normalizeEmail(rawId) : normalizePhoneNumber(rawId);

  const db = await bootstrapDatabase();
  const rows = await db
    .select()
    .from(users)
    .where(isEmail ? eq(users.email, normalizedId) : eq(users.phone, normalizedId))
    .limit(1);

  if (rows.length === 0) {
    await recordAuditLog({
      action: "LOGIN_FAILED_UNKNOWN_USER",
      ipAddress: input.ipAddress ?? null,
      metadata: { via: isEmail ? "email" : "phone" },
    });
    throw new AuthServiceError("Invalid credentials.", 401, "INVALID_CREDENTIALS");
  }

  const user = rows[0];
  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    await recordAuditLog({
      actorUserId: user.id,
      actorRole: user.role,
      action: "LOGIN_FAILED_BAD_PASSWORD",
      ipAddress: input.ipAddress ?? null,
    });
    throw new AuthServiceError("Invalid credentials.", 401, "INVALID_CREDENTIALS");
  }

  if (user.status === "suspended") {
    throw new AuthServiceError("This account has been suspended. Contact support.", 403, "ACCOUNT_SUSPENDED");
  }

  if (!user.emailVerifiedAt) {
    throw new AuthServiceError(
      "Please verify your email address before signing in.",
      403,
      "EMAIL_UNVERIFIED"
    );
  }

  if (!isEmail && !user.phoneVerifiedAt) {
    throw new AuthServiceError(
      "Please verify your mobile number via OTP first, or sign in with your verified email.",
      403,
      "PHONE_UNVERIFIED"
    );
  }

  const sessionInfo = await createUserSession({
    userId: user.id,
    twoFactorVerified: user.role !== "owner",
    userAgent: input.userAgent ?? null,
    ipAddress: input.ipAddress ?? null,
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorRole: user.role,
    action: "USER_LOGIN",
    ipAddress: input.ipAddress ?? null,
  });

  return {
    user: {
      id: user.id,
      role: user.role as "user" | "owner",
      fullName: user.fullName,
      displayName: user.displayName,
      email: user.email,
      twoFactorEnabled: user.twoFactorEnabled,
    },
    requiresTwoFactor: user.role === "owner",
    mustEnrollTwoFactor: user.role === "owner" && !user.twoFactorEnabled,
    sessionInfo,
  };
}

export async function requestPasswordResetCode(emailInput: string, ipAddress?: string | null) {
  const email = normalizeEmail(emailInput);
  const db = await bootstrapDatabase();
  const [user] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user) {
    return { deliveryStatus: "not_sent_if_unknown" as const };
  }

  const challenge = await issueVerificationChallenge({
    userId: user.id,
    purpose: "password_reset",
    target: user.email,
    ttlMinutes: 15,
  });

  await recordAuditLog({
    actorUserId: user.id,
    action: "PASSWORD_RESET_REQUESTED",
    ipAddress: ipAddress ?? null,
  });

  return {
    deliveryStatus: challenge.deliveryStatus,
    devOtpCode: challenge.devPreviewCode,
    devResetLink: challenge.devPreviewLink,
  };
}

export async function completePasswordReset(input: {
  email: string;
  otp?: string;
  linkToken?: string;
  newPassword: string;
  confirmPassword: string;
  ipAddress?: string | null;
}) {
  if (input.newPassword !== input.confirmPassword) {
    throw new AuthServiceError("Passwords do not match.", 400, "PASSWORD_MISMATCH");
  }
  if (!/^(?=.*[A-Za-z])(?=.*\d).{8,128}$/.test(input.newPassword)) {
    throw new AuthServiceError(
      "Password must be at least 8 characters and include a letter and number.",
      400,
      "WEAK_PASSWORD"
    );
  }

  const db = await bootstrapDatabase();
  const now = new Date();
  const email = normalizeEmail(input.email);

  let tokenRow: (typeof verificationTokens.$inferSelect) | undefined;
  if (input.linkToken) {
    const hash = sha256Hex(input.linkToken.trim());
    [tokenRow] = await db
      .select()
      .from(verificationTokens)
      .where(
        and(
          eq(verificationTokens.purpose, "password_reset"),
          eq(verificationTokens.linkTokenHash, hash),
          isNull(verificationTokens.consumedAt),
          gt(verificationTokens.expiresAt, now)
        )
      )
      .limit(1);
  } else if (input.otp) {
    [tokenRow] = await db
      .select()
      .from(verificationTokens)
      .where(
        and(
          eq(verificationTokens.purpose, "password_reset"),
          eq(verificationTokens.target, email),
          isNull(verificationTokens.consumedAt),
          gt(verificationTokens.expiresAt, now)
        )
      )
      .limit(1);

    if (tokenRow) {
      if (tokenRow.attempts >= tokenRow.maxAttempts) {
        throw new AuthServiceError("Too many reset attempts.", 429, "OTP_ATTEMPTS_EXCEEDED");
      }
      if (!timingSafeEqualString(tokenRow.codeHash, sha256Hex(input.otp.trim()))) {
        await db
          .update(verificationTokens)
          .set({ attempts: tokenRow.attempts + 1 })
          .where(eq(verificationTokens.id, tokenRow.id));
        throw new AuthServiceError("Invalid verification code.", 400, "INVALID_OTP");
      }
    }
  }

  if (!tokenRow || !tokenRow.userId) {
    throw new AuthServiceError("Invalid or expired password reset token.", 400, "INVALID_TOKEN");
  }

  const newHash = await hashPassword(input.newPassword);
  await db
    .update(users)
    .set({ passwordHash: newHash, updatedAt: now })
    .where(eq(users.id, tokenRow.userId));

  await db
    .update(verificationTokens)
    .set({ consumedAt: now })
    .where(eq(verificationTokens.id, tokenRow.id));

  await revokeAllUserSessions(tokenRow.userId);

  await createUserNotification({
    userId: tokenRow.userId,
    category: "security",
    title: "Password changed successfully",
    body: "Your password was reset and all previous active sessions were logged out for your security.",
    sendEmail: true,
  });

  await recordAuditLog({
    actorUserId: tokenRow.userId,
    action: "PASSWORD_RESET_COMPLETED",
    ipAddress: input.ipAddress ?? null,
  });
}

export async function setupInitialOwnerAccount(input: {
  bootstrapToken: string;
  email: string;
  phone: string;
  fullName: string;
  password: string;
  confirmPassword: string;
  ipAddress?: string | null;
}) {
  const configuredToken = process.env.OWNER_BOOTSTRAP_TOKEN?.trim();
  if (!configuredToken || configuredToken.length < 16) {
    throw new AuthServiceError(
      "OWNER_BOOTSTRAP_TOKEN is not configured in server environment variables.",
      503,
      "BOOTSTRAP_UNCONFIGURED"
    );
  }
  if (!timingSafeEqualString(input.bootstrapToken.trim(), configuredToken)) {
    throw new AuthServiceError("Invalid owner setup token.", 403, "INVALID_BOOTSTRAP_TOKEN");
  }

  const expectedEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const normalizedEmail = normalizeEmail(input.email);
  if (expectedEmail && normalizedEmail !== expectedEmail) {
    throw new AuthServiceError(
      "Email does not match the authorised owner account configured in server environment.",
      403,
      "OWNER_EMAIL_MISMATCH"
    );
  }

  const normalizedPhone = normalizePhoneNumber(input.phone);
  const expectedPhoneRaw = process.env.OWNER_PHONE?.trim();
  if (expectedPhoneRaw && normalizedPhone !== normalizePhoneNumber(expectedPhoneRaw)) {
    throw new AuthServiceError(
      "Contact number does not match the authorised owner number configured in server environment.",
      403,
      "OWNER_PHONE_MISMATCH"
    );
  }

  if (input.password !== input.confirmPassword) {
    throw new AuthServiceError("Passwords do not match.", 400, "PASSWORD_MISMATCH");
  }
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}$/.test(input.password)) {
    throw new AuthServiceError(
      "Owner password must be >= 12 characters with uppercase, lowercase, digit, and special character.",
      400,
      "WEAK_OWNER_PASSWORD"
    );
  }

  const db = await bootstrapDatabase();
  const existingOwners = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, "owner"))
    .limit(1);

  if (existingOwners.length > 0) {
    throw new AuthServiceError(
      "Owner account has already been initialized.",
      409,
      "OWNER_ALREADY_EXISTS"
    );
  }

  const enrollment = await generateOwnerTotpEnrollment(normalizedEmail);
  const now = new Date();
  const ownerId = `owner-${crypto.randomUUID()}`;

  await db.insert(users).values({
    id: ownerId,
    role: "owner",
    fullName: input.fullName.trim(),
    displayName: "VerbalRise Owner",
    email: normalizedEmail,
    emailVerifiedAt: now,
    phone: normalizedPhone,
    phoneVerifiedAt: now,
    passwordHash: await hashPassword(input.password),
    termsAcceptedAt: now,
    privacyAcceptedAt: now,
    city: "Bengaluru",
    ageRange: "25-30",
    roleStatus: "professional",
    fieldOrOccupation: "Platform Owner",
    twoFactorEnabled: false,
    twoFactorSecretEnc: enrollment.encryptedSecret,
    twoFactorRecoveryHashes: enrollment.recoveryCodeHashes,
    status: "active",
  });

  await db.insert(userPreferences).values({ userId: ownerId });

  const sessionInfo = await createUserSession({
    userId: ownerId,
    twoFactorVerified: false,
    ipAddress: input.ipAddress ?? null,
  });

  await recordAuditLog({
    actorUserId: ownerId,
    actorRole: "owner",
    action: "OWNER_INITIAL_SETUP",
    ipAddress: input.ipAddress ?? null,
  });

  return {
    ownerId,
    sessionInfo,
    qrDataUrl: enrollment.qrDataUrl,
    base32Secret: enrollment.base32Secret,
    recoveryCodes: enrollment.recoveryCodes,
  };
}

export async function beginOwnerTotpEnrollment(session: AuthenticatedSession) {
  if (session.role !== "owner") {
    throw new AuthServiceError("Forbidden.", 403, "FORBIDDEN");
  }
  const db = await bootstrapDatabase();
  const enrollment = await generateOwnerTotpEnrollment(session.email);
  await db
    .update(users)
    .set({
      twoFactorSecretEnc: enrollment.encryptedSecret,
      twoFactorRecoveryHashes: enrollment.recoveryCodeHashes,
      twoFactorEnabled: false,
      updatedAt: new Date(),
    })
    .where(eq(users.id, session.userId));

  return {
    qrDataUrl: enrollment.qrDataUrl,
    base32Secret: enrollment.base32Secret,
    recoveryCodes: enrollment.recoveryCodes,
  };
}

export async function verifyOwnerTwoFactorChallenge(input: {
  session: AuthenticatedSession;
  code: string;
  ipAddress?: string | null;
}) {
  if (input.session.role !== "owner") {
    throw new AuthServiceError("Forbidden.", 403, "FORBIDDEN");
  }

  const db = await bootstrapDatabase();
  const [owner] = await db
    .select()
    .from(users)
    .where(eq(users.id, input.session.userId))
    .limit(1);

  if (!owner || !owner.twoFactorSecretEnc) {
    throw new AuthServiceError("2FA enrollment is required first.", 400, "2FA_NOT_ENROLLED");
  }

  const cleaned = input.code.trim().toUpperCase();
  let verified = verifyTotpCode(owner.twoFactorSecretEnc, cleaned);

  if (!verified && owner.twoFactorRecoveryHashes.length > 0) {
    const recoveryHash = sha256Hex(cleaned);
    const matchIdx = owner.twoFactorRecoveryHashes.findIndex((h) =>
      timingSafeEqualString(h, recoveryHash)
    );
    if (matchIdx >= 0) {
      verified = true;
      const remaining = owner.twoFactorRecoveryHashes.filter((_, i) => i !== matchIdx);
      await db
        .update(users)
        .set({ twoFactorRecoveryHashes: remaining, updatedAt: new Date() })
        .where(eq(users.id, owner.id));
    }
  }

  if (!verified) {
    await recordAuditLog({
      actorUserId: owner.id,
      actorRole: "owner",
      action: "OWNER_2FA_FAILED",
      ipAddress: input.ipAddress ?? null,
    });
    throw new AuthServiceError("Invalid two-factor authentication code.", 401, "INVALID_2FA");
  }

  if (!owner.twoFactorEnabled) {
    await db
      .update(users)
      .set({ twoFactorEnabled: true, updatedAt: new Date() })
      .where(eq(users.id, owner.id));
  }

  await db
    .update(sessions)
    .set({ twoFactorVerified: true, lastSeenAt: new Date() })
    .where(eq(sessions.id, input.session.sessionId));

  await recordAuditLog({
    actorUserId: owner.id,
    actorRole: "owner",
    action: "OWNER_2FA_VERIFIED",
    ipAddress: input.ipAddress ?? null,
  });

  return { verified: true };
}
