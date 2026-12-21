import { NextResponse, type NextRequest } from "next/server";

/**
 * Cheap first gate: no session cookie → straight to /login. The (protected)
 * layout then verifies the session with the API.
 */
export function proxy(req: NextRequest) {
  if (req.cookies.has("hedge_sid")) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = req.nextUrl.pathname === "/" ? "" : `?next=${encodeURIComponent(req.nextUrl.pathname)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/", "/dashboard/:path*", "/evaluations/:path*", "/users/:path*", "/pilots/:path*", "/metatrader/:path*", "/settings/:path*"],
};
