import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = ["/login", "/register", "/forgot", "/reset", "/api/health", "/api/altcha"];
/** Token-gated pages that must open without an account. */
const PUBLIC_PREFIXES = ["/board/", "/join/", "/qa/"];

/**
 * A cheap redirect for visitors without a session cookie. It is not the access
 * check: pages and actions verify the session against the database (guards.ts).
 */
export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PATHS.includes(pathname) || PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }
  if (!getSessionCookie(request, { cookiePrefix: "stative-boards" })) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|api/attachments).*)"],
};
