import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PATIENT_PREFIXES = [
  "/dashboard",
  "/dashboard/appointments",
  "/dashboard/prescriptions",
  "/dashboard/records",
  "/dashboard/reminders",
  "/dashboard/profile",
  "/dashboard/settings",
  "/dashboard/queue",
];

function isProtectedPatientPath(pathname: string): boolean {
  if (pathname === "/dashboard") return true;
  return PROTECTED_PATIENT_PREFIXES.some(
    (prefix) => prefix !== "/dashboard" && pathname.startsWith(prefix)
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const authCookie = request.cookies.get("med_auth_token")?.value;
  const portalCookie = request.cookies.get("med_portal")?.value;

  if (pathname === "/admin/login" || pathname === "/admin/login/") {
    return NextResponse.redirect(new URL("/staff/login?next=/admin", request.url));
  }

  if (pathname.startsWith("/admin")) {
    if (!authCookie || portalCookie !== "staff") {
      const url = new URL("/staff/login", request.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/staff") && !pathname.startsWith("/staff/login")) {
    if (!authCookie || portalCookie !== "staff") {
      const url = new URL("/staff/login", request.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (isProtectedPatientPath(pathname)) {
    if (!authCookie) {
      const url = new URL("/login", request.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  runtime: "nodejs",
  matcher: ["/dashboard/:path*", "/staff/:path*", "/admin/:path*"],
};
