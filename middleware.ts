import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  CLEAR_PASSKEY_SESSION_COOKIE,
  WINTERMUTE_HOST,
  WINTERMUTE_ORIGIN,
  parsePasskeySession,
} from "@/lib/passkey-session";

const BRAIN_API_KEY = process.env.BRAIN_API_KEY;

function hasBearerKey(req: NextRequest): boolean {
  if (!BRAIN_API_KEY) return false;
  const auth = req.headers.get("authorization");
  if (!auth) return false;
  const [scheme, token] = auth.split(" ");
  return scheme?.toLowerCase() === "bearer" && token === BRAIN_API_KEY;
}

function hasNextAuthCookie(req: NextRequest): boolean {
  return !!(
    req.cookies.get("authjs.session-token")?.value ||
    req.cookies.get("__Secure-authjs.session-token")?.value
  );
}

function getPublicHost(req: NextRequest): string {
  const raw =
    req.headers.get("x-molly-public-host") ||
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    req.nextUrl.hostname;
  return raw.split(",")[0]!.trim().toLowerCase().replace(/:\d+$/, "");
}

function isDocumentNavigation(req: NextRequest, pathname: string): boolean {
  const accept = req.headers.get("accept") || "";
  if (accept.includes("text/html")) return true;
  return !/\.(?:js|css|map|png|jpe?g|webp|svg|ico|woff2?|json|pdf)$/i.test(pathname);
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const publicHost = getPublicHost(req);
  const isLocal = publicHost === "localhost" || publicHost === "127.0.0.1";
  const publicOrigin = publicHost
    ? `${isLocal ? "http" : "https"}://${publicHost}${isLocal && req.nextUrl.port ? `:${req.nextUrl.port}` : ""}`
    : req.nextUrl.origin;

  const isPasskeyHost = publicHost === WINTERMUTE_HOST;

  if (pathname === "/explorer" || pathname.startsWith("/explorer/")) {
    return NextResponse.redirect(new URL("/live", publicOrigin));
  }

  // Open machine / auth / crawler routes
  if (pathname === "/robots.txt" || pathname === "/api/passkey" || pathname.startsWith("/api/passkey/")) {
    return NextResponse.next();
  }

  // NextAuth API routes — NextAuth handles its own security
  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  // Cron endpoints — Vercel Cron injects Authorization: Bearer ${CRON_SECRET}
  if (pathname.startsWith("/api/cron/")) {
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

  // Determine user session (Unified fatal3rr passkey session OR legacy NextAuth on non-passkey hosts)
  const passkeySession = await parsePasskeySession(req.headers.get("cookie"));
  const hasUserSession = isPasskeyHost
    ? Boolean(passkeySession)
    : Boolean(passkeySession) || hasNextAuthCookie(req);

  // Command log — POST from VM scripts (API key), GET from UI (session)
  if (pathname === "/api/commands/log") {
    if (req.method === "POST" && hasBearerKey(req)) return NextResponse.next();
    if (req.method === "GET" && hasUserSession) return NextResponse.next();
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Commands — POST from UI (session), GET from watcher/Molly (API key)
  if (pathname === "/api/commands" || pathname === "/api/commands/pending") {
    if (req.method === "GET" && hasBearerKey(req)) return NextResponse.next();
    if (req.method === "POST" && hasUserSession) return NextResponse.next();
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // VM status — POST from watcher (API key), GET from UI (session)
  if (pathname === "/api/vm-status") {
    if (req.method === "POST" && hasBearerKey(req)) return NextResponse.next();
    if (req.method === "GET" && hasUserSession) return NextResponse.next();
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // SSE stream, WebSocket, models, assets — require valid user session
  if (
    pathname === "/api/brain-events/stream" ||
    pathname === "/api/ws" ||
    pathname.startsWith("/api/models/") ||
    pathname.startsWith("/api/assets/")
  ) {
    if (hasUserSession) return NextResponse.next();
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Passkey gate pages are always reachable (even before login)
  const isPasskeyGatePath =
    pathname === "/_auth" ||
    pathname === "/_auth/" ||
    pathname === "/auth" ||
    pathname === "/auth/";

  if (isPasskeyHost) {
    // On wintermute.fatal3rr.com, /login redirects cleanly to the passkey gate
    if (pathname === "/login") {
      return NextResponse.redirect(`${WINTERMUTE_ORIGIN}/_auth/${search}`, 302);
    }

    if (isPasskeyGatePath) {
      return NextResponse.next();
    }

    if (!passkeySession) {
      const nextTarget = pathname === "/" ? "/live" : `${pathname}${search}`;
      return NextResponse.redirect(
        `${WINTERMUTE_ORIGIN}/_auth/?next=${encodeURIComponent(nextTarget)}`,
        302,
      );
    }

    // Live revocation & subdomain ACL check on document navigations via Node /api/passkey?a=status
    if (isDocumentNavigation(req, pathname)) {
      try {
        const checkRes = await fetch(`${WINTERMUTE_ORIGIN}/api/passkey?a=status`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: req.headers.get("cookie") || "",
          },
          body: "{}",
        });
        const checkData = (await checkRes.json().catch(() => ({}))) as { signedIn?: boolean };
        if (!checkRes.ok || !checkData.signedIn) {
          const nextTarget = pathname === "/" ? "/live" : `${pathname}${search}`;
          const res = NextResponse.redirect(
            `${WINTERMUTE_ORIGIN}/_auth/?revoked=1&next=${encodeURIComponent(nextTarget)}`,
            302,
          );
          res.headers.set("Set-Cookie", CLEAR_PASSKEY_SESSION_COOKIE);
          return res;
        }
      } catch {
        const nextTarget = pathname === "/" ? "/live" : `${pathname}${search}`;
        return NextResponse.redirect(
          `${WINTERMUTE_ORIGIN}/_auth/?next=${encodeURIComponent(nextTarget)}`,
          302,
        );
      }
    }

    if (pathname === "/") {
      return NextResponse.redirect(`${WINTERMUTE_ORIGIN}/live`, 302);
    }

    const res = NextResponse.next();
    res.headers.set("Cache-Control", "private, no-store");
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return res;
  }

  // Legacy hosts (nulltruth.com, molly.fatal3rr.com proxy, localhost)
  const publicRoutes = ["/", "/login", "/_auth", "/_auth/", "/auth", "/auth/"];
  const isPublicRoute = publicRoutes.includes(pathname);

  if (!isPublicRoute && !hasUserSession) {
    const loginUrl = new URL("/login", publicOrigin);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if ((pathname === "/login" || pathname === "/") && hasUserSession) {
    return NextResponse.redirect(new URL("/live", publicOrigin));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
