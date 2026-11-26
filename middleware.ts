import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const BRAIN_API_KEY = process.env.BRAIN_API_KEY;

function hasBearerKey(req: NextRequest): boolean {
  if (!BRAIN_API_KEY) return false;
  const auth = req.headers.get("authorization");
  if (!auth) return false;
  const [scheme, token] = auth.split(" ");
  return scheme?.toLowerCase() === "bearer" && token === BRAIN_API_KEY;
}

function hasSessionToken(req: NextRequest): boolean {
  return !!(
    req.cookies.get("authjs.session-token")?.value ||
    req.cookies.get("__Secure-authjs.session-token")?.value
  );
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const publicHost = req.headers.get("x-molly-public-host") || req.headers.get("x-forwarded-host");
  const publicOrigin = publicHost ? `https://${publicHost}` : req.nextUrl.origin;

  if (pathname === "/explorer" || pathname.startsWith("/explorer/")) {
    return NextResponse.redirect(new URL("/live", publicOrigin));
  }

  // Auth API routes — NextAuth handles its own security
  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  // Brain events POST/GET — Molly pushes with API key
  if (pathname === "/api/brain-events") {
    if (hasBearerKey(req)) return NextResponse.next();
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Brain events history query — persistent-store read path, API key required
  if (pathname === "/api/brain-events/history") {
    if (hasBearerKey(req)) return NextResponse.next();
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Cron endpoints — Vercel Cron injects Authorization: Bearer ${CRON_SECRET}
  // automatically. Middleware passes through and the route handler does the
  // actual CRON_SECRET check, because middleware doesn't know about that env
  // var by design (CRON_SECRET is route-scoped, not middleware-scoped).
  if (pathname.startsWith("/api/cron/")) {
    return NextResponse.next();
  }

  // Command log — POST from VM scripts (API key), GET from UI (session)
  if (pathname === "/api/commands/log") {
    if (req.method === "POST" && hasBearerKey(req)) return NextResponse.next();
    if (req.method === "GET" && hasSessionToken(req)) return NextResponse.next();
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Commands — POST from UI (session), GET from watcher/Molly (API key)
  if (pathname === "/api/commands" || pathname === "/api/commands/pending") {
    if (req.method === "GET" && hasBearerKey(req)) return NextResponse.next();
    if (req.method === "POST" && hasSessionToken(req)) return NextResponse.next();
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // VM status — POST from watcher (API key), GET from UI (session)
  if (pathname === "/api/vm-status") {
    if (req.method === "POST" && hasBearerKey(req)) return NextResponse.next();
    if (req.method === "GET" && hasSessionToken(req)) return NextResponse.next();
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // SSE stream, WebSocket, models, assets — require valid session
  if (
    pathname === "/api/brain-events/stream" ||
    pathname === "/api/ws" ||
    pathname.startsWith("/api/models/") ||
    pathname.startsWith("/api/assets/")
  ) {
    if (hasSessionToken(req)) return NextResponse.next();
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Public pages — only login and root
  const publicRoutes = ["/", "/login"];
  const isPublicRoute = publicRoutes.includes(pathname);
  const isLoggedIn = hasSessionToken(req);

  if (!isPublicRoute && !isLoggedIn) {
    const loginUrl = new URL("/login", publicOrigin);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if ((pathname === "/login" || pathname === "/") && isLoggedIn) {
    return NextResponse.redirect(new URL("/live", publicOrigin));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
