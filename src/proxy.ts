import { NextRequest, NextResponse } from "next/server";
import { isValidApiKey, isValidSessionCookie, SESSION_COOKIE } from "@/lib/auth";

const PUBLIC_PATHS = new Set([
  "/login",
  "/api/login",
  "/api/health",
  "/manifest.webmanifest",
  "/sw.js",
  "/pdf.worker.min.mjs",
]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  const cookie = request.cookies.get(SESSION_COOKIE)?.value;
  const apiKey = request.headers.get("x-api-key");

  if (isValidSessionCookie(cookie) || isValidApiKey(apiKey)) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};