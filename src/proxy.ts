import { NextResponse, type NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { readSessionToken, SESSION_COOKIE } from "@/server/session-token";

/** Sends visitors without a valid session to the login page before anything renders. */
export function proxy(request: NextRequest): NextResponse {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (readSessionToken(token, new Date(), getEnv("SESSION_SECRET"))) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
