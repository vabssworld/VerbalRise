import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "vr_session";

const PROTECTED_APP_PREFIXES = ["/app", "/checkout", "/onboarding"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtectedApp = PROTECTED_APP_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  // Optimistic cookie-presence check at the proxy edge;
  // full DB session verification + RBAC runs in server layouts and API handlers.
  if (isProtectedApp) {
    const cookieVal = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!cookieVal) {
      const loginUrl = new URL("/auth", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (pathname.startsWith("/admin") && pathname !== "/admin/setup" && pathname !== "/admin/login") {
    const cookieVal = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!cookieVal) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/app/:path*",
    "/checkout/:path*",
    "/onboarding/:path*",
    "/admin/:path*",
  ],
};
