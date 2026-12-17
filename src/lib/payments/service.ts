import crypto from "node:crypto";
import { and, desc, eq, ne } from "drizzle-orm";
import { bootstrapDatabase } from "@/db/bootstrap";
import {
  paymentTransactions,
  subscriptionPlans,
  subscriptions,
  users,
} from "@/db/schema";
import { ServiceValidationError } from "@/lib/auth/guards";
import { AuthenticatedSession } from "@/lib/auth/session";
import {
  createUserNotification,
  notifyPlatformOwner,
} from "@/lib/notifications/service";
import { recordAuditLog } from "@/lib/security/audit";
import { timingSafeEqualString } from "@/lib/security/crypto";

// Static checkout destination constants.
// Owner email & personal contact phone are intentionally excluded from checkout payloads.
export const VERBALRISE_UPI_ID = "vaibhaavibhanuse14@oksbi";
export const VERBALRISE_UPI_QR_PATH = "/images/upi-qr.jpg";

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() &&
      process.env.RAZORPAY_KEY_SECRET?.trim()
  );
}

export async function listActiveSubscriptionPlans() {
  const db = await bootstrapDatabase();
  return await db
    .select()
    .from(subscriptionPlans)
    .where(eq(subscriptionPlans.active, true))
    .orderBy(subscriptionPlans.priceInr);
}

export async function initiateSubscriptionPayment(params: {
  session: AuthenticatedSession;
  planId: string;
  paymentMethod: "upi_qr" | "razorpay";
  ipAddress?: string | null;
}) {
  const db = await bootstrapDatabase();
  const [plan] = await db
    .select()
    .from(subscriptionPlans)
    .where(
      and(
        eq(subscriptionPlans.id, params.planId),
        eq(subscriptionPlans.active, true)
      )
    )
    .limit(1);

  if (!plan) {
    throw new ServiceValidationError("Selected plan was not found.", 404, "PLAN_NOT_FOUND");
  }
  if (plan.priceInr <= 0 || plan.tier === "free") {
    throw new ServiceValidationError(
      "Free tier does not require payment.",
      400,
      "FREE_PLAN_NO_CHECKOUT"
    );
  }

  let gatewayOrderId: string | null = null;
  if (params.paymentMethod === "razorpay") {
    if (!isRazorpayConfigured()) {
      throw new ServiceValidationError(
        "Razorpay gateway credentials are not configured. Please pay via UPI QR verification instead.",
        503,
        "RAZORPAY_NOT_CONFIGURED"
      );
    }

    const auth = Buffer.from(
      `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
    ).toString("base64");
    const orderRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: plan.priceInr * 100,
        currency: "INR",
        receipt: `vr_${crypto.randomBytes(6).toString("hex")}`,
        notes: {
          userId: params.session.userId,
          planId: plan.id,
        },
      }),
    });

    if (!orderRes.ok) {
      throw new ServiceValidationError(
        "Unable to initiate gateway order right now.",
        502,
        "GATEWAY_ORDER_FAILED"
      );
    }
    const orderJson = (await orderRes.json()) as { id: string };
    gatewayOrderId = orderJson.id;
  }

  const txId = `pay-${crypto.randomUUID()}`;
  await db.insert(paymentTransactions).values({
    id: txId,
    userId: params.session.userId,
    planId: plan.id,
    amountInr: plan.priceInr,
    currency: "INR",
    paymentMethod: params.paymentMethod,
    upiId: VERBALRISE_UPI_ID,
    gatewayOrderId,
    status: "initiated",
    refundStatus: "none",
  });

  await recordAuditLog({
    actorUserId: params.session.userId,
    actorRole: params.session.role,
    action: "PAYMENT_INITIATED",
    targetType: "payment",
    targetId: txId,
    ipAddress: params.ipAddress ?? null,
    metadata: { planId: plan.id, amountInr: plan.priceInr, method: params.paymentMethod },
  });

  return {
    transactionId: txId,
    plan: {
      id: plan.id,
      name: plan.name,
      tier: plan.tier,
      priceInr: plan.priceInr,
      durationDays: plan.durationDays,
    },
    paymentMethod: params.paymentMethod,
    upiId: VERBALRISE_UPI_ID,
    qrImagePath: VERBALRISE_UPI_QR_PATH,
    upiDeepLink: `upi://pay?pa=${encodeURIComponent(VERBALRISE_UPI_ID)}&pn=${encodeURIComponent("VerbalRise")}&am=${plan.priceInr}&cu=INR&tn=${encodeURIComponent(`VerbalRise ${plan.name}`)}`,
    gatewayOrderId,
    razorpayKeyId:
      params.paymentMethod === "razorpay" ? process.env.RAZORPAY_KEY_ID ?? null : null,
  };
}

export async function submitUpiPaymentReference(params: {
  userId: string;
  transactionId: string;
  upiTransactionRef: string;
  payerNote?: string;
  ipAddress?: string | null;
}) {
  const cleanedRef = params.upiTransactionRef.trim().toUpperCase();
  if (!/^[A-Z0-9-]{8,40}$/.test(cleanedRef)) {
    throw new ServiceValidationError(
      "Enter a valid 12-digit UPI UTR / transaction reference number from your payment app.",
      400,
      "INVALID_UTR"
    );
  }

  const db = await bootstrapDatabase();

  // Enforce ownership: users can ONLY update their own transactions.
  const [tx] = await db
    .select()
    .from(paymentTransactions)
    .where(
      and(
        eq(paymentTransactions.id, params.transactionId),
        eq(paymentTransactions.userId, params.userId)
      )
    )
    .limit(1);

  if (!tx) {
    throw new ServiceValidationError("Payment record not found.", 404, "PAYMENT_NOT_FOUND");
  }

  if (tx.status === "verified") {
    throw new ServiceValidationError("This payment is already verified.", 409, "ALREADY_VERIFIED");
  }
  if (tx.status !== "initiated") {
    throw new ServiceValidationError(
      "This payment is already awaiting review or finalized.",
      409,
      "INVALID_PAYMENT_STATE"
    );
  }

  // Prevent duplicate UTR reuse across transactions
  const duplicate = await db
    .select({ id: paymentTransactions.id })
    .from(paymentTransactions)
    .where(
      and(
        eq(paymentTransactions.upiTransactionRef, cleanedRef),
        ne(paymentTransactions.id, tx.id),
        ne(paymentTransactions.status, "rejected"),
        ne(paymentTransactions.status, "failed")
      )
    )
    .limit(1);

  if (duplicate.length > 0) {
    throw new ServiceValidationError(
      "This UPI transaction reference has already been submitted.",
      409,
      "DUPLICATE_UTR"
    );
  }

  const now = new Date();
  await db
    .update(paymentTransactions)
    .set({
      upiTransactionRef: cleanedRef,
      notes: params.payerNote?.trim() || null,
      status: "pending_verification",
      updatedAt: now,
    })
    .where(eq(paymentTransactions.id, tx.id));

  await createUserNotification({
    userId: params.userId,
    category: "payment",
    title: "UPI reference submitted for verification",
    body: `Reference ${cleanedRef} (₹${tx.amountInr}) is pending reconciliation. Premium access activates once confirmed.`,
    linkHref: "/pricing",
    sendEmail: true,
  });

  await notifyPlatformOwner({
    category: "payment",
    title: `Pending UPI verification: ₹${tx.amountInr}`,
    body: `Transaction ${tx.id} submitted UTR ${cleanedRef} for plan ${tx.planId}. Reconcile in Admin → Payments before granting access.`,
    linkHref: "/admin?tab=payments",
  });

  await recordAuditLog({
    actorUserId: params.userId,
    action: "UPI_REFERENCE_SUBMITTED",
    targetType: "payment",
    targetId: tx.id,
    ipAddress: params.ipAddress ?? null,
    metadata: { upiTransactionRef: cleanedRef, amountInr: tx.amountInr },
  });

  return {
    transactionId: tx.id,
    status: "pending_verification" as const,
    upiTransactionRef: cleanedRef,
  };
}

export async function reconcilePaymentByOwner(params: {
  ownerId: string;
  transactionId: string;
  decision: "verify" | "reject" | "mark_failed" | "refund";
  note?: string;
  ipAddress?: string | null;
}) {
  const db = await bootstrapDatabase();
  const now = new Date();

  const result = await db.transaction(async (trx) => {
    const [tx] = await trx
      .select()
      .from(paymentTransactions)
      .where(eq(paymentTransactions.id, params.transactionId))
      .limit(1);

    if (!tx) {
      throw new ServiceValidationError("Transaction not found.", 404, "PAYMENT_NOT_FOUND");
    }

    const [plan] = await trx
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.id, tx.planId))
      .limit(1);

    if (!plan) {
      throw new ServiceValidationError("Plan missing.", 404, "PLAN_NOT_FOUND");
    }

    if (params.decision === "verify") {
      if (tx.status === "verified") {
        return { transaction: tx, subscriptionId: tx.subscriptionId };
      }
      if (tx.status === "refunded") {
        throw new ServiceValidationError("Cannot verify a refunded payment.", 400);
      }

      // Expire/replace older active subscriptions cleanly
      await trx
        .update(subscriptions)
        .set({ status: "cancelled", cancelReason: "Upgraded or renewed", updatedAt: now })
        .where(
          and(
            eq(subscriptions.userId, tx.userId),
            eq(subscriptions.status, "active")
          )
        );

      const subId = `sub-${crypto.randomUUID()}`;
      const expiresAt = new Date(
        now.getTime() + plan.durationDays * 24 * 60 * 60 * 1000
      );

      await trx.insert(subscriptions).values({
        id: subId,
        userId: tx.userId,
        planId: plan.id,
        status: "active",
        startedAt: now,
        expiresAt,
      });

      const [updatedTx] = await trx
        .update(paymentTransactions)
        .set({
          status: "verified",
          subscriptionId: subId,
          verifiedByOwnerId: params.ownerId,
          verifiedAt: now,
          notes: params.note?.trim() || tx.notes,
          updatedAt: now,
        })
        .where(eq(paymentTransactions.id, tx.id))
        .returning();

      return { transaction: updatedTx, subscriptionId: subId, planName: plan.name };
    }

    if (params.decision === "refund") {
      if (tx.status !== "verified") {
        throw new ServiceValidationError("Only verified payments can be marked refunded.", 400);
      }
      if (tx.subscriptionId) {
        await trx
          .update(subscriptions)
          .set({
            status: "cancelled",
            cancelledAt: now,
            cancelReason: params.note?.trim() || "Refunded by owner",
            updatedAt: now,
          })
          .where(eq(subscriptions.id, tx.subscriptionId));
      }

      const [updatedTx] = await trx
        .update(paymentTransactions)
        .set({
          status: "refunded",
          refundStatus: "refunded",
          notes: params.note?.trim() || tx.notes,
          verifiedByOwnerId: params.ownerId,
          updatedAt: now,
        })
        .where(eq(paymentTransactions.id, tx.id))
        .returning();

      return { transaction: updatedTx, subscriptionId: tx.subscriptionId, planName: plan.name };
    }

    const targetStatus = params.decision === "reject" ? "rejected" : "failed";
    const [updatedTx] = await trx
      .update(paymentTransactions)
      .set({
        status: targetStatus,
        notes: params.note?.trim() || tx.notes,
        verifiedByOwnerId: params.ownerId,
        verifiedAt: now,
        updatedAt: now,
      })
      .where(eq(paymentTransactions.id, tx.id))
      .returning();

    return { transaction: updatedTx, subscriptionId: tx.subscriptionId, planName: plan.name };
  });

  await recordAuditLog({
    actorUserId: params.ownerId,
    actorRole: "owner",
    action: `OWNER_PAYMENT_${params.decision.toUpperCase()}`,
    targetType: "payment",
    targetId: params.transactionId,
    ipAddress: params.ipAddress ?? null,
    metadata: { note: params.note ?? null },
  });

  const tx = result.transaction;
  if (params.decision === "verify") {
    await createUserNotification({
      userId: tx.userId,
      category: "subscription",
      title: `${result.planName} activated`,
      body: `Your payment of ₹${tx.amountInr} has been verified. Your premium features are now active.`,
      linkHref: "/app/dashboard",
      sendEmail: true,
    });
    await notifyPlatformOwner({
      category: "payment",
      title: `Payment verified: ₹${tx.amountInr} (${result.planName})`,
      body: `Subscription activated for user ${tx.userId}.`,
    });
  } else if (params.decision === "refund") {
    await createUserNotification({
      userId: tx.userId,
      category: "payment",
      title: "Refund processed",
      body: `Your payment ₹${tx.amountInr} (${tx.id}) was marked refunded and subscription updated.`,
      linkHref: "/app/settings",
      sendEmail: true,
    });
  } else {
    await createUserNotification({
      userId: tx.userId,
      category: "payment",
      title: "Payment could not be verified",
      body:
        params.note?.trim() ||
        `We could not match payment ₹${tx.amountInr}. Please check your UTR reference or contact support.`,
      linkHref: "/pricing",
      sendEmail: true,
    });
  }

  return result;
}

export async function processRazorpayWebhookEvent(
  rawBody: string,
  signature: string
): Promise<{ handled: boolean; eventType: string }> {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret) {
    throw new ServiceValidationError("Webhook secret not configured.", 503, "WEBHOOK_UNCONFIGURED");
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  if (!timingSafeEqualString(expected, signature)) {
    throw new ServiceValidationError("Invalid webhook signature.", 401, "INVALID_SIGNATURE");
  }

  const payload = JSON.parse(rawBody) as {
    event: string;
    payload?: {
      payment?: {
        entity?: {
          id: string;
          order_id?: string;
          status?: string;
          error_description?: string;
        };
      };
    };
  };

  const paymentEntity = payload.payload?.payment?.entity;
  if (!paymentEntity?.order_id) {
    return { handled: false, eventType: payload.event };
  }

  const db = await bootstrapDatabase();
  const [tx] = await db
    .select()
    .from(paymentTransactions)
    .where(eq(paymentTransactions.gatewayOrderId, paymentEntity.order_id))
    .limit(1);

  if (!tx) {
    return { handled: false, eventType: payload.event };
  }

  if (payload.event === "payment.captured") {
    await db
      .update(paymentTransactions)
      .set({ gatewayPaymentId: paymentEntity.id, updatedAt: new Date() })
      .where(eq(paymentTransactions.id, tx.id));
    await reconcilePaymentByOwner({
      ownerId: "webhook-razorpay",
      transactionId: tx.id,
      decision: "verify",
      note: `Verified automatically via Razorpay webhook (${paymentEntity.id})`,
    });
    return { handled: true, eventType: payload.event };
  }

  if (payload.event === "payment.failed") {
    await db
      .update(paymentTransactions)
      .set({
        gatewayPaymentId: paymentEntity.id,
        status: "failed",
        notes: paymentEntity.error_description ?? "Razorpay payment failed",
        updatedAt: new Date(),
      })
      .where(eq(paymentTransactions.id, tx.id));
    await notifyPlatformOwner({
      category: "payment",
      title: `Failed payment attempt: ₹${tx.amountInr}`,
      body: `Razorpay payment failed for transaction ${tx.id}.`,
    });
    return { handled: true, eventType: payload.event };
  }

  return { handled: false, eventType: payload.event };
}

export async function getUserPaymentsAndSubscription(userId: string) {
  const db = await bootstrapDatabase();
  const [ownerSafeCheck] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!ownerSafeCheck) return { subscriptions: [], transactions: [] };

  const subs = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .orderBy(desc(subscriptions.createdAt))
    .limit(15);

  const txns = await db
    .select()
    .from(paymentTransactions)
    .where(eq(paymentTransactions.userId, userId))
    .orderBy(desc(paymentTransactions.createdAt))
    .limit(25);

  return { subscriptions: subs, transactions: txns };
}
