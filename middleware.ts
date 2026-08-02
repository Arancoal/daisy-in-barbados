import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isAdminPage = pathname.startsWith("/admin") && pathname !== "/admin/login";
  const isProtectedApi =
    (pathname.startsWith("/api/listing") && req.method !== "GET") ||
    pathname.startsWith("/api/admin/password") ||
    pathname.startsWith("/api/admin/users/password") ||
    pathname.startsWith("/api/availability/import-ical") ||
    pathname.startsWith("/api/payments/validate") ||
    pathname.startsWith("/api/payments/config");
  const isSuggestApi = pathname.startsWith("/api/pricing/suggest") && req.method === "POST";

  let res: NextResponse;

  if (isAdminPage || isProtectedApi || isSuggestApi) {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const session = await verifySessionToken(token);
    if (!session.valid) {
      if (isAdminPage) {
        const loginUrl = new URL("/admin/login", req.url);
        return NextResponse.redirect(loginUrl);
      }
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    res = NextResponse.next();
  } else {
    res = NextResponse.next();
  }

  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  return res;
}

export const config = {
  matcher: [
    "/",
    "/admin/:path*",
    "/api/listing/:path*",
    "/api/pricing/suggest",
    "/api/admin/password",
    "/api/admin/users/password",
    "/api/availability/import-ical",
    "/api/payments/validate",
    "/api/payments/config"
  ]
};
