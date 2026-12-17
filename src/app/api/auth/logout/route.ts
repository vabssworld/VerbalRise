import { NextResponse } from "next/server";
import { z } from "zod";
import { mapErrorToResponse } from "@/lib/auth/guards";
import {
  clearSessionCookie,
  getSessionFromRequest,
  revokeAllUserSessions,
  revokeCurrentSession,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/security/audit";

const logoutSchema = z
  .object({
    allSessions: z.boolean().optional(),
  })
  .optional();

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => undefined);
    const parsed = logoutSchema.safeParse(body);
    const all = parsed.success ? Boolean(parsed.data?.allSessions) : false;

    const session = await getSessionFromRequest(req);
    const cookieHeader = req.headers.get("cookie") ?? "";
    const rawCookie = cookieHeader
      .split(";")
      .map((s) => s.trim())
      .find((s) => s.startsWith(`${SESSION_COOKIE_NAME}=`))
      ?.slice(SESSION_COOKIE_NAME.length + 1);

    if (all && session) {
      await revokeAllUserSessions(session.userId);
      await recordAuditLog({
        actorUserId: session.userId,
        actorRole: session.role,
        action: "USER_LOGOUT_ALL_SESSIONS",
      });
    } else {
      await revokeCurrentSession(rawCookie ? decodeURIComponent(rawCookie) : undefined);
    }

    const response = NextResponse.json({ loggedOut: true, allSessions: all });
    clearSessionCookie(response);
    return response;
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
