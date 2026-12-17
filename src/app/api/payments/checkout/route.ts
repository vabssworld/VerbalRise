import { NextResponse } from "next/server";
import { z } from "zod";
import { mapErrorToResponse, requireApiSession } from "@/lib/auth/guards";
import {
  getUserPaymentsAndSubscription,
  initiateSubscriptionPayment,
  submitUpiPaymentReference,
} from "@/lib/payments/service";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";

const initiateSchema = z.object({
  planId: z.string().min(1).max(60),
  paymentMethod: z.enum(["upi_qr", "razorpay"]).default("upi_qr"),
});

const submitRefSchema = z.object({
  transactionId: z.string().min(1).max(120),
  upiTransactionRef: z.string().min(8).max(40),
  payerNote: z.string().max(240).optional(),
});

export async function GET(req: Request) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const history = await getUserPaymentsAndSubscription(auth.session.userId);
    return NextResponse.json(history);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function POST(req: Request) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const ip = extractClientIp(req);
    const rl = await checkRateLimit({
      key: `pay-init:${auth.session.userId}`,
      limit: 15,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many checkout attempts. Retry in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const parsed = initiateSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid plan selection." }, { status: 400 });
    }

    const initiated = await initiateSubscriptionPayment({
      session: auth.session,
      planId: parsed.data.planId,
      paymentMethod: parsed.data.paymentMethod,
      ipAddress: ip,
    });

    return NextResponse.json(initiated, { status: 201 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function PATCH(req: Request) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const ip = extractClientIp(req);
    const parsed = submitRefSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Enter a valid UPI transaction reference." },
        { status: 400 }
      );
    }

    const updated = await submitUpiPaymentReference({
      userId: auth.session.userId,
      transactionId: parsed.data.transactionId,
      upiTransactionRef: parsed.data.upiTransactionRef,
      payerNote: parsed.data.payerNote,
      ipAddress: ip,
    });

    return NextResponse.json(updated);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
