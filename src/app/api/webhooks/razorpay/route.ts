import { NextResponse } from "next/server";
import { mapErrorToResponse } from "@/lib/auth/guards";
import { processRazorpayWebhookEvent } from "@/lib/payments/service";

export async function POST(req: Request) {
  try {
    const signature = req.headers.get("x-razorpay-signature");
    if (!signature) {
      return NextResponse.json({ error: "Missing webhook signature." }, { status: 401 });
    }

    const rawBody = await req.text();
    const res = await processRazorpayWebhookEvent(rawBody, signature);
    return NextResponse.json(res);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
