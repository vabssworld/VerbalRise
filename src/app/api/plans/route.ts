import { NextResponse } from "next/server";
import { CANONICAL_PLANS } from "@/db/bootstrap";
import { isDatabaseConfigured } from "@/db";
import {
  isRazorpayConfigured,
  listActiveSubscriptionPlans,
} from "@/lib/payments/service";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({
        plans: CANONICAL_PLANS,
        source: "catalog-default",
        razorpayConfigured: isRazorpayConfigured(),
      });
    }

    const plans = await listActiveSubscriptionPlans();
    return NextResponse.json({
      plans,
      source: "database",
      razorpayConfigured: isRazorpayConfigured(),
    });
  } catch {
    return NextResponse.json({
      plans: CANONICAL_PLANS,
      source: "catalog-fallback",
      razorpayConfigured: isRazorpayConfigured(),
    });
  }
}
