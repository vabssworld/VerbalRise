import { NextResponse } from "next/server";
import { z } from "zod";
import { mapErrorToResponse, requireApiSession } from "@/lib/auth/guards";
import { extractClientIp } from "@/lib/security/rate-limit";
import {
  changeUserPassword,
  confirmEmailOrPhoneChange,
  exportUserPersonalData,
  getUserSettingsSnapshot,
  requestEmailOrPhoneChange,
  requestUserAccountDeletion,
  updateUserSettings,
} from "@/lib/settings/service";

const patchSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  city: z.string().max(80).optional(),
  ageRange: z.string().max(24).optional(),
  roleStatus: z.enum(["student", "graduate", "professional"]).optional(),
  fieldOrOccupation: z.string().max(120).nullable().optional(),
  goals: z.array(z.string()).optional(),
  preferences: z
    .object({
      dailyMinutesTarget: z.number().int().min(5).max(120).optional(),
      dailyReminderEnabled: z.boolean().optional(),
      emailNotificationsEnabled: z.boolean().optional(),
      eventRemindersEnabled: z.boolean().optional(),
      chatNotificationsEnabled: z.boolean().optional(),
      marketingEmailsEnabled: z.boolean().optional(),
      voiceConsentGranted: z.boolean().optional(),
      voiceRetentionDays: z.number().int().min(1).max(365).optional(),
      shareDisplayNameInCohorts: z.boolean().optional(),
    })
    .optional(),
});

const postActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("request-contact-change"),
    type: z.enum(["email", "phone"]),
    newValue: z.string().min(4).max(180),
    currentPassword: z.string().min(1).max(128),
  }),
  z.object({
    action: z.literal("confirm-contact-change"),
    type: z.enum(["email", "phone"]),
    newValue: z.string().min(4).max(180),
    otp: z.string().min(4).max(12),
  }),
  z.object({
    action: z.literal("change-password"),
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(8).max(128),
    confirmPassword: z.string().min(8).max(128),
    twoFactorCode: z.string().optional(),
  }),
  z.object({
    action: z.literal("request-deletion"),
    currentPassword: z.string().min(1).max(128),
    reason: z.string().max(400).optional(),
  }),
  z.object({
    action: z.literal("export-data"),
  }),
]);

export async function GET(req: Request) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const snapshot = await getUserSettingsSnapshot(auth.session.userId);
    return NextResponse.json(snapshot);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function PATCH(req: Request) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings update." },
        { status: 400 }
      );
    }

    const updated = await updateUserSettings(
      auth.session,
      {
        ...parsed.data,
        goals: parsed.data.goals as never,
      },
      extractClientIp(req)
    );
    return NextResponse.json(updated);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function POST(req: Request) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = postActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid action request." },
        { status: 400 }
      );
    }

    const ip = extractClientIp(req);
    if (parsed.data.action === "request-contact-change") {
      const res = await requestEmailOrPhoneChange(auth.session, parsed.data);
      return NextResponse.json(res);
    }

    if (parsed.data.action === "confirm-contact-change") {
      const res = await confirmEmailOrPhoneChange(auth.session, parsed.data, ip);
      return NextResponse.json(res);
    }

    if (parsed.data.action === "change-password") {
      await changeUserPassword(auth.session, parsed.data, ip);
      return NextResponse.json({ changed: true });
    }

    if (parsed.data.action === "request-deletion") {
      await requestUserAccountDeletion(auth.session, parsed.data, ip);
      return NextResponse.json({ deletionRequested: true });
    }

    if (parsed.data.action === "export-data") {
      const exportPayload = await exportUserPersonalData(auth.session.userId);
      return NextResponse.json({ exportPayload });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
