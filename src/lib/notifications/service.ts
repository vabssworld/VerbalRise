import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { Resend } from "resend";
import { bootstrapDatabase } from "@/db/bootstrap";
import { notifications, userPreferences, users } from "@/db/schema";

export type EmailDispatchResult = {
  status: "sent" | "skipped_unconfigured" | "failed";
  error?: string;
};

export type SmsDispatchResult = {
  status: "sent" | "skipped_unconfigured" | "failed";
  error?: string;
};

let resendClient: Resend | null = null;

function getResendClient(): Resend | null {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return null;
  if (!resendClient) {
    resendClient = new Resend(key);
  }
  return resendClient;
}

export function isEmailDeliveryConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim());
}

export function isSmsDeliveryConfigured(): boolean {
  return Boolean(
    process.env.SMS_OTP_WEBHOOK_URL?.trim() ||
      (process.env.TWILIO_ACCOUNT_SID?.trim() &&
        process.env.TWILIO_AUTH_TOKEN?.trim() &&
        process.env.TWILIO_FROM_NUMBER?.trim())
  );
}

export async function sendTransactionalEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailDispatchResult> {
  const client = getResendClient();
  const from = process.env.EMAIL_FROM?.trim();
  if (!client || !from) {
    return { status: "skipped_unconfigured" };
  }

  try {
    const res = await client.emails.send({
      from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
    if (res.error) {
      return { status: "failed", error: res.error.message };
    }
    return { status: "sent" };
  } catch (err) {
    return {
      status: "failed",
      error: err instanceof Error ? err.message : "Email dispatch failed",
    };
  }
}

export async function sendSmsOtpMessage(input: {
  toPhone: string;
  message: string;
}): Promise<SmsDispatchResult> {
  const webhookUrl = process.env.SMS_OTP_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const bearer = process.env.SMS_OTP_WEBHOOK_TOKEN?.trim();
      if (bearer) headers.Authorization = `Bearer ${bearer}`;
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({ to: input.toPhone, body: input.message }),
      });
      if (!res.ok) {
        return { status: "failed", error: `SMS webhook responded ${res.status}` };
      }
      return { status: "sent" };
    } catch (err) {
      return {
        status: "failed",
        error: err instanceof Error ? err.message : "SMS webhook failed",
      };
    }
  }

  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const fromNumber = process.env.TWILIO_FROM_NUMBER?.trim();
  if (sid && token && fromNumber) {
    try {
      const body = new URLSearchParams({
        To: input.toPhone,
        From: fromNumber,
        Body: input.message,
      });
      const auth = Buffer.from(`${sid}:${token}`).toString("base64");
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: body.toString(),
        }
      );
      if (!res.ok) {
        return { status: "failed", error: `Twilio responded ${res.status}` };
      }
      return { status: "sent" };
    } catch (err) {
      return {
        status: "failed",
        error: err instanceof Error ? err.message : "Twilio SMS failed",
      };
    }
  }

  return { status: "skipped_unconfigured" };
}

export async function createUserNotification(input: {
  userId: string;
  category: "security" | "verification" | "payment" | "subscription" | "event" | "chat" | "system";
  title: string;
  body: string;
  linkHref?: string;
  sendEmail?: boolean;
}): Promise<void> {
  const db = await bootstrapDatabase();
  let emailStatus: "not_applicable" | "sent" | "skipped_unconfigured" | "failed" =
    "not_applicable";

  if (input.sendEmail) {
    const [userRow] = await db
      .select({ email: users.email, fullName: users.fullName })
      .from(users)
      .where(eq(users.id, input.userId))
      .limit(1);
    const [prefRow] = await db
      .select({ emailNotificationsEnabled: userPreferences.emailNotificationsEnabled })
      .from(userPreferences)
      .where(eq(userPreferences.userId, input.userId))
      .limit(1);

    const allowed = input.category === "security" || (prefRow?.emailNotificationsEnabled ?? true);
    if (userRow?.email && allowed) {
      const dispatch = await sendTransactionalEmail({
        to: userRow.email,
        subject: `VerbalRise: ${input.title}`,
        text: `${input.title}\n\n${input.body}\n`,
        html: `<div style="font-family:Inter,Arial,sans-serif;color:#122138;"><h2>${escapeHtml(input.title)}</h2><p>${escapeHtml(input.body)}</p><p style="color:#69778B;font-size:12px;">VerbalRise — From practice to presence</p></div>`,
      });
      emailStatus = dispatch.status;
    }
  }

  await db.insert(notifications).values({
    id: crypto.randomUUID(),
    userId: input.userId,
    audience: "user",
    category: input.category,
    title: input.title,
    body: input.body,
    linkHref: input.linkHref ?? null,
    emailStatus,
  });
}

export async function notifyPlatformOwner(input: {
  category: "security" | "verification" | "payment" | "subscription" | "event" | "chat" | "system";
  title: string;
  body: string;
  linkHref?: string;
}): Promise<void> {
  try {
    const db = await bootstrapDatabase();
    const [ownerRow] = await db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(eq(users.role, "owner"))
      .limit(1);

    const targetEmail = ownerRow?.email || process.env.OWNER_EMAIL?.trim().toLowerCase() || null;
    let emailStatus: "not_applicable" | "sent" | "skipped_unconfigured" | "failed" =
      "not_applicable";

    if (targetEmail) {
      const dispatch = await sendTransactionalEmail({
        to: targetEmail,
        subject: `[VerbalRise Owner Alert] ${input.title}`,
        text: `${input.title}\n\n${input.body}\n`,
        html: `<div style="font-family:Inter,Arial,sans-serif;color:#122138;"><p style="font-size:12px;color:#E46036;font-weight:700;">VERBALRISE OWNER ALERT</p><h2>${escapeHtml(input.title)}</h2><p>${escapeHtml(input.body)}</p></div>`,
      });
      emailStatus = dispatch.status;
    }

    await db.insert(notifications).values({
      id: crypto.randomUUID(),
      userId: ownerRow?.id ?? null,
      audience: "owner",
      category: input.category,
      title: input.title,
      body: input.body,
      linkHref: input.linkHref ?? "/admin",
      emailStatus,
    });
  } catch {
    // Owner notification failure must not break primary user action.
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
