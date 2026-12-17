import { NextResponse } from "next/server";
import { DatabaseNotConfiguredError } from "@/db";
import { AuthServiceError } from "@/lib/auth/service";
import {
  AuthenticatedSession,
  getCurrentSession,
  getSessionFromRequest,
} from "@/lib/auth/session";

export async function requireApiSession(
  req: Request
): Promise<
  | { ok: true; session: AuthenticatedSession }
  | { ok: false; response: NextResponse }
> {
  try {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Authentication required." },
          { status: 401 }
        ),
      };
    }
    if (!session.emailVerified) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Email verification required before continuing." },
          { status: 403 }
        ),
      };
    }
    return { ok: true, session };
  } catch (err) {
    return { ok: false, response: mapErrorToResponse(err) };
  }
}

export async function requireOwnerApiSession(
  req: Request,
  options?: { allowUnverifiedTwoFactor?: boolean }
): Promise<
  | { ok: true; session: AuthenticatedSession }
  | { ok: false; response: NextResponse }
> {
  const res = await requireApiSession(req);
  if (!res.ok) return res;

  if (res.session.role !== "owner") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden: owner access required." },
        { status: 403 }
      ),
    };
  }

  if (
    !options?.allowUnverifiedTwoFactor &&
    (!res.session.twoFactorEnabled || !res.session.twoFactorVerified)
  ) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Two-factor verification required for owner portal.",
          code: "OWNER_2FA_REQUIRED",
        },
        { status: 403 }
      ),
    };
  }

  return res;
}

export async function getServerPageSession(): Promise<AuthenticatedSession | null> {
  return await getCurrentSession();
}

export function mapErrorToResponse(err: unknown): NextResponse {
  if (err instanceof DatabaseNotConfiguredError) {
    return NextResponse.json(
      {
        error: err.message,
        code: err.code,
      },
      { status: 503 }
    );
  }
  if (err instanceof AuthServiceError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.status }
    );
  }
  if (err instanceof ServiceValidationError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.status }
    );
  }
  const message =
    err instanceof Error ? err.message : "An unexpected error occurred.";
  return NextResponse.json({ error: message }, { status: 500 });
}

export class ServiceValidationError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(message: string, status = 400, code = "VALIDATION_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}
