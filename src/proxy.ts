import { NextResponse, type NextRequest } from "next/server";

/**
 * Same-origin API: the browser calls /api/* on this site, and this proxy forwards it to the
 * Cloudflare Worker. Keeping the API on the site's own origin means the session cookie is a
 * normal first-party, HttpOnly cookie (cross-site cookies are blocked by modern browsers).
 *
 * API_ORIGIN and API_PROXY_SECRET are server-only env vars (no NEXT_PUBLIC_ prefix), so they
 * never reach the browser.
 */
export function proxy(request: NextRequest) {
  const origin = process.env.API_ORIGIN;
  if (!origin) {
    return NextResponse.json({ error: { code: "not_configured", message: "The store is offline right now." } }, { status: 503 });
  }

  const target = new URL(request.nextUrl.pathname + request.nextUrl.search, origin);
  const headers = new Headers(request.headers);

  // Never trust these from the browser; only this proxy may set them.
  headers.delete("x-proxy-auth");
  headers.delete("x-client-ip");
  const secret = process.env.API_PROXY_SECRET;
  if (secret) {
    headers.set("x-proxy-auth", secret);
    // On Vercel, x-real-ip / x-forwarded-for are set by the platform from the actual connection.
    const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (ip) headers.set("x-client-ip", ip);
  }

  return NextResponse.rewrite(target, { request: { headers } });
}

export const config = {
  matcher: "/api/:path*",
};
