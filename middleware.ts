import { NextResponse, type NextRequest } from "next/server";
import { verifySessionToken } from "@/lib/auth";
import { isSuperAdminEmail, SESSION_COOKIE_NAME } from "@/lib/auth-config";

export async function middleware(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = await verifySessionToken(token);

  const pathname = request.nextUrl.pathname;
  const isSuperAdmin =
    user?.role === "super_admin" || isSuperAdminEmail(user?.email);

  const isAuthRoute = pathname.startsWith("/login");
  const isDashboardRoute = pathname.startsWith("/dashboard");
  const isSuperAdminRoute = pathname.startsWith("/super-admin");
  const isExpiredRoute = pathname.startsWith("/expired");

  // Unauthenticated user attempting to access protected routes
  if (!user && (isDashboardRoute || isSuperAdminRoute || isExpiredRoute)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  // Authenticated user on login page
  if (user && isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = isSuperAdmin
      ? "/super-admin"
      : user.role === "tenant_staff"
      ? "/dashboard/scanner"
      : "/dashboard";
    return NextResponse.redirect(url);
  }

  // Super Admin protection
  if (isSuperAdminRoute && !isSuperAdmin) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - api/ (API routes handle their own auth)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images / svg static assets
     */
    "/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
