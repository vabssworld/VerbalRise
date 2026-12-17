import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  isEmailDeliveryConfigured,
  isSmsDeliveryConfigured,
} from "@/lib/notifications/service";
import { isRazorpayConfigured } from "@/lib/payments/service";
import {
  isAiProviderConfigured,
  isPrivateBlobConfigured,
} from "@/lib/voice/analyzer";

export async function GET() {
  let dbReachable = false;
  if (isDatabaseConfigured()) {
    try {
      await getDb().execute(sql`SELECT 1`);
      dbReachable = true;
    } catch {
      dbReachable = false;
    }
  }

  return NextResponse.json({
    ok: dbReachable,
    services: {
      database: dbReachable,
      privateBlobStorage: isPrivateBlobConfigured(),
      aiVoiceAndCoach: isAiProviderConfigured(),
      emailDelivery: isEmailDeliveryConfigured(),
      smsOtpDelivery: isSmsDeliveryConfigured(),
      razorpayGateway: isRazorpayConfigured(),
    },
  });
}
