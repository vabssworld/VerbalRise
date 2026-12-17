import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { bootstrapDatabase } from "@/db/bootstrap";
import { isDatabaseConfigured } from "@/db";
import { notifications } from "@/db/schema";
import { getSessionFromRequest } from "@/lib/auth/session";

export async function GET(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({
        authenticated: false,
        databaseConfigured: false,
        session: null,
        unreadNotifications: 0,
      });
    }

    const session = await getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({
        authenticated: false,
        databaseConfigured: true,
        session: null,
        unreadNotifications: 0,
      });
    }

    const db = await bootstrapDatabase();
    const [unreadRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, session.userId),
          eq(notifications.audience, "user"),
          sql`${notifications.readAt} IS NULL`
        )
      );

    return NextResponse.json({
      authenticated: true,
      databaseConfigured: true,
      session,
      unreadNotifications: unreadRow?.count ?? 0,
    });
  } catch {
    return NextResponse.json({
      authenticated: false,
      databaseConfigured: isDatabaseConfigured(),
      session: null,
      unreadNotifications: 0,
    });
  }
}
