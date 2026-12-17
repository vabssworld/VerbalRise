import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { bootstrapDatabase } from "@/db/bootstrap";
import { notifications } from "@/db/schema";
import { getAdminOverviewSnapshot } from "@/lib/admin/service";
import { mapErrorToResponse, requireOwnerApiSession } from "@/lib/auth/guards";

export async function GET(req: Request) {
  const auth = await requireOwnerApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const overview = await getAdminOverviewSnapshot();
    return NextResponse.json({
      owner: {
        userId: auth.session.userId,
        email: auth.session.email,
        phone: auth.session.phone,
        fullName: auth.session.fullName,
      },
      ...overview,
    });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function POST(req: Request) {
  const auth = await requireOwnerApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const db = await bootstrapDatabase();
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notifications.audience, "owner"),
          sql`${notifications.readAt} IS NULL`
        )
      );
    return NextResponse.json({ ok: true });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
