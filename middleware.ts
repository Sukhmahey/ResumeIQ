import { NextResponse, type NextRequest } from "next/server";

const DASHBOARD_PREFIXES = ["/profile", "/job-search", "/analyzer", "/history"];
const AUTH_PREFIXES = ["/login", "/register"];

function hasSessionToken(req: NextRequest): boolean {
  return (
    req.cookies.has("authjs.session-token") ||
    req.cookies.has("__Secure-authjs.session-token")
  );
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isLoggedIn = hasSessionToken(req);

  if (pathname === "/") {
    const dest = isLoggedIn ? "/analyzer" : "/login";
    return NextResponse.redirect(new URL(dest, req.url));
  }

  const isOnDashboard = DASHBOARD_PREFIXES.some((p) => pathname.startsWith(p));
  const isOnAuthPage = AUTH_PREFIXES.some((p) => pathname.startsWith(p));

  if (isOnDashboard && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (isOnAuthPage && isLoggedIn) {
    return NextResponse.redirect(new URL("/profile", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
