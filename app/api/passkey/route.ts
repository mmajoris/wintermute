// Unified fatal3rr.com Passkey Authentication & Invite Enrollment API for wintermute.fatal3rr.com.
// Integrates directly with admin.fatal3rr.com via the shared private Vercel Blob store:
//   - passkeys.json       (Mike's owner passkeys, RP ID: fatal3rr.com)
//   - access/guests.json  (Unified guest passkeys with per-host ACL & instant revocation)
//   - access/invites.json (Unified invites created in admin.fatal3rr.com)
//   - access/audit.json   (Unified audit log)

import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticatorTransportFuture,
} from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { get, put } from "@vercel/blob";
import {
  CLEAR_CHALLENGE_COOKIE,
  CLEAR_PASSKEY_SESSION_COOKIE,
  RP_ID,
  WINTERMUTE_HOST,
  WINTERMUTE_ORIGIN,
  buildChallengeCookie,
  buildPasskeySessionCookie,
  parsePasskeySession,
  takeChallengeCookie,
  type PasskeySessionInfo,
  type PasskeySessionRole,
} from "@/lib/passkey-session";

export const runtime = "nodejs";

const LEGACY_PASSKEYS_BLOB = "passkeys.json";
const GUESTS_BLOB = "access/guests.json";
const INVITES_BLOB = "access/invites.json";
const AUDIT_BLOB = "access/audit.json";

interface LegacyPasskey {
  id: string;
  publicKey: string;
  counter: number;
  transports?: AuthenticatorTransportFuture[];
  created: string;
  label?: string;
  role?: PasskeySessionRole;
  lastUsed?: string;
}

interface UnifiedGuestPasskey {
  id: string;
  publicKey: string;
  counter: number;
  transports?: AuthenticatorTransportFuture[];
  label: string;
  email?: string;
  note?: string;
  allowedHosts: string[];
  revoked: boolean;
  revokedAt?: string;
  created: string;
  lastUsed?: string;
  lastHost?: string;
}

interface UnifiedInvite {
  token: string;
  label: string;
  email?: string;
  note?: string;
  allowedHosts: string[];
  primaryHost: string;
  landingPath: string;
  maxUses: number;
  uses: number;
  created: string;
  expires: number;
  revoked?: boolean;
}

interface AuditEvent {
  id: string;
  at: string;
  action: string;
  actor: string;
  target: string;
  host?: string;
  detail?: string;
}

async function loadPrivateJson<T>(path: string, fallback: T): Promise<T> {
  try {
    const res = await get(path, { access: "private", useCache: false });
    if (!res || res.statusCode !== 200) return fallback;
    return JSON.parse(await new Response(res.stream).text()) as T;
  } catch (err) {
    if ((err as Error).name === "BlobNotFoundError") return fallback;
    throw err;
  }
}

async function savePrivateJson(path: string, data: unknown): Promise<void> {
  await put(path, JSON.stringify(data, null, 2), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

function randomToken(bytes = 12): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  let s = "";
  for (const b of arr) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function appendAudit(event: Omit<AuditEvent, "id" | "at">): Promise<void> {
  const current = await loadPrivateJson<AuditEvent[]>(AUDIT_BLOB, []);
  current.unshift({ id: randomToken(9), at: new Date().toISOString(), ...event });
  await savePrivateJson(AUDIT_BLOB, current.slice(0, 250));
}

function json(body: unknown, status = 200, cookies: string[] = []): Response {
  const headers = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  });
  for (const c of cookies) headers.append("Set-Cookie", c);
  return new Response(JSON.stringify(body), { status, headers });
}

function getRequestHost(req: Request): string {
  const raw =
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    new URL(req.url).hostname;
  return raw.split(",")[0]!.trim().toLowerCase().replace(/:\d+$/, "");
}

async function isSessionStillAllowed(session: PasskeySessionInfo): Promise<boolean> {
  if (session.role === "owner") {
    const owners = await loadPrivateJson<Array<{ id: string; role?: string }>>(
      LEGACY_PASSKEYS_BLOB,
      [],
    );
    return owners.some((p) => p.id === session.passkeyId && (p.role ?? "owner") === "owner");
  }
  const guests = await loadPrivateJson<
    Array<{ id: string; revoked?: boolean; allowedHosts?: string[] }>
  >(GUESTS_BLOB, []);
  const match = guests.find((g) => g.id === session.passkeyId);
  return Boolean(
    match &&
      !match.revoked &&
      Array.isArray(match.allowedHosts) &&
      match.allowedHosts.includes(WINTERMUTE_HOST),
  );
}

function findValidInvite(invites: UnifiedInvite[], rawToken: unknown): UnifiedInvite | null {
  if (typeof rawToken !== "string" || !rawToken.trim()) return null;
  const token = rawToken.trim();
  const inv = invites.find(
    (i) =>
      i.token === token &&
      !i.revoked &&
      i.expires > Date.now() &&
      i.uses < i.maxUses &&
      Array.isArray(i.allowedHosts) &&
      i.allowedHosts.includes(WINTERMUTE_HOST),
  );
  return inv ?? null;
}

function safeLandingPath(path: string | undefined): string {
  if (
    !path ||
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.startsWith("/_auth") ||
    path.startsWith("/auth")
  ) {
    return "/live";
  }
  return path;
}

export async function POST(req: Request): Promise<Response> {
  const reqHost = getRequestHost(req);
  if (reqHost !== WINTERMUTE_HOST) {
    return json({ error: `Sign in at ${WINTERMUTE_ORIGIN}` }, 400);
  }

  const action = new URL(req.url).searchParams.get("a");
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const cookieHeader = req.headers.get("cookie");

  switch (action) {
    case "status": {
      const session = await parsePasskeySession(cookieHeader);
      const allowed = session ? await isSessionStillAllowed(session) : false;
      return json({
        signedIn: allowed,
        role: allowed ? session?.role : null,
      });
    }

    case "logout": {
      return json({ ok: true }, 200, [CLEAR_PASSKEY_SESSION_COOKIE, CLEAR_CHALLENGE_COOKIE]);
    }

    case "invite-check": {
      const invites = await loadPrivateJson<UnifiedInvite[]>(INVITES_BLOB, []);
      const inv = findValidInvite(invites, body.invite);
      if (!inv) return json({ valid: false });
      return json({
        valid: true,
        label: inv.label,
        landingPath: safeLandingPath(inv.landingPath),
        maxUses: inv.maxUses,
        expires: inv.expires,
      });
    }

    case "register-options": {
      const [invites, guests, legacy] = await Promise.all([
        loadPrivateJson<UnifiedInvite[]>(INVITES_BLOB, []),
        loadPrivateJson<UnifiedGuestPasskey[]>(GUESTS_BLOB, []),
        loadPrivateJson<LegacyPasskey[]>(LEGACY_PASSKEYS_BLOB, []),
      ]);
      const inv = findValidInvite(invites, body.invite);
      if (!inv) {
        return json(
          { error: "This invite link has expired, was revoked, or has already been used." },
          403,
        );
      }

      const slug =
        inv.label
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "guest";

      const exclude = [
        ...guests.map((g) => ({ id: g.id, transports: g.transports })),
        ...legacy.map((p) => ({ id: p.id, transports: p.transports })),
      ];

      const options = await generateRegistrationOptions({
        rpName: "Wintermute · fatal3rr",
        rpID: RP_ID,
        userName: slug,
        userDisplayName: inv.label,
        userID: new TextEncoder().encode(`${slug}-${randomToken(6)}`),
        attestationType: "none",
        excludeCredentials: exclude,
        authenticatorSelection: {
          residentKey: "preferred",
          userVerification: "required",
        },
      });
      return json(options, 200, [await buildChallengeCookie("reg", options.challenge)]);
    }

    case "register-verify": {
      const [invites, guests] = await Promise.all([
        loadPrivateJson<UnifiedInvite[]>(INVITES_BLOB, []),
        loadPrivateJson<UnifiedGuestPasskey[]>(GUESTS_BLOB, []),
      ]);
      const inv = findValidInvite(invites, body.invite);
      if (!inv) {
        return json(
          { error: "This invite link has expired, was revoked, or has already been used." },
          403,
        );
      }

      const expectedChallenge = await takeChallengeCookie(cookieHeader, "reg");
      if (!expectedChallenge) {
        return json({ error: "Enrollment timed out. Please try again." }, 400);
      }

      const responseObj = body.response as Parameters<typeof verifyRegistrationResponse>[0]["response"];
      const result = await verifyRegistrationResponse({
        response: responseObj,
        expectedChallenge,
        expectedOrigin: WINTERMUTE_ORIGIN,
        expectedRPID: RP_ID,
        requireUserVerification: true,
      }).catch((err: Error) => ({ verified: false as const, error: err.message }));

      if (!result.verified || !("registrationInfo" in result) || !result.registrationInfo) {
        return json(
          { error: "error" in result ? result.error : "Passkey could not be verified." },
          400,
        );
      }

      const { credential } = result.registrationInfo;
      const now = new Date().toISOString();
      const deviceLabel =
        inv.maxUses > 1 && typeof body.guestName === "string" && body.guestName.trim()
          ? `${inv.label} (${body.guestName.trim().slice(0, 32)})`
          : inv.label;

      guests.unshift({
        id: credential.id,
        publicKey: isoBase64URL.fromBuffer(credential.publicKey),
        counter: credential.counter,
        transports: credential.transports,
        label: deviceLabel,
        email: inv.email,
        note: inv.note,
        allowedHosts: inv.allowedHosts,
        revoked: false,
        created: now,
        lastUsed: now,
        lastHost: WINTERMUTE_HOST,
      });
      await savePrivateJson(GUESTS_BLOB, guests);

      inv.uses += 1;
      const remainingInvites = invites.filter(
        (i) => !i.revoked && i.expires > Date.now() && i.uses < i.maxUses,
      );
      await savePrivateJson(INVITES_BLOB, remainingInvites);

      await appendAudit({
        action: "passkey.enrolled",
        actor: deviceLabel,
        target: deviceLabel,
        host: WINTERMUTE_HOST,
        detail: `Granted: ${inv.allowedHosts.join(", ")}`,
      });

      return json(
        { ok: true, label: deviceLabel, landingPath: safeLandingPath(inv.landingPath) },
        200,
        [await buildPasskeySessionCookie("guest", credential.id), CLEAR_CHALLENGE_COOKIE],
      );
    }

    case "login-options": {
      const [legacy, guests] = await Promise.all([
        loadPrivateJson<LegacyPasskey[]>(LEGACY_PASSKEYS_BLOB, []),
        loadPrivateJson<UnifiedGuestPasskey[]>(GUESTS_BLOB, []),
      ]);
      const owners = legacy.filter((p) => (p.role ?? "owner") === "owner");
      const activeGuests = guests.filter(
        (g) =>
          !g.revoked &&
          Array.isArray(g.allowedHosts) &&
          g.allowedHosts.includes(WINTERMUTE_HOST),
      );
      const allowCredentials = [
        ...owners.map((p) => ({ id: p.id, transports: p.transports })),
        ...activeGuests.map((g) => ({ id: g.id, transports: g.transports })),
      ];
      if (allowCredentials.length === 0) {
        return json({ error: "No authorized passkeys enrolled yet." }, 409);
      }

      const options = await generateAuthenticationOptions({
        rpID: RP_ID,
        allowCredentials,
        userVerification: "required",
      });
      return json(options, 200, [await buildChallengeCookie("login", options.challenge)]);
    }

    case "login-verify": {
      const expectedChallenge = await takeChallengeCookie(cookieHeader, "login");
      if (!expectedChallenge) {
        return json({ error: "Sign-in timed out. Try again." }, 400);
      }

      const [legacy, guests] = await Promise.all([
        loadPrivateJson<LegacyPasskey[]>(LEGACY_PASSKEYS_BLOB, []),
        loadPrivateJson<UnifiedGuestPasskey[]>(GUESTS_BLOB, []),
      ]);
      const responseObj = body.response as Parameters<typeof verifyAuthenticationResponse>[0]["response"];
      const credId = responseObj?.id;

      // 1. Check Mike's Owner Passkeys
      const ownerMatch = legacy.find((p) => p.id === credId && (p.role ?? "owner") === "owner");
      if (ownerMatch) {
        const result = await verifyAuthenticationResponse({
          response: responseObj,
          expectedChallenge,
          expectedOrigin: WINTERMUTE_ORIGIN,
          expectedRPID: RP_ID,
          requireUserVerification: true,
          credential: {
            id: ownerMatch.id,
            publicKey: isoBase64URL.toBuffer(ownerMatch.publicKey),
            counter: ownerMatch.counter,
            transports: ownerMatch.transports,
          },
        }).catch((err: Error) => ({ verified: false as const, error: err.message }));

        if (!result.verified || !("authenticationInfo" in result)) {
          return json({ error: "error" in result ? result.error : "Sign-in failed." }, 403);
        }

        ownerMatch.counter = result.authenticationInfo.newCounter;
        ownerMatch.lastUsed = new Date().toISOString();
        await savePrivateJson(LEGACY_PASSKEYS_BLOB, legacy);
        await appendAudit({
          action: "passkey.login",
          actor: ownerMatch.label || "Mike",
          target: ownerMatch.label || "Mike",
          host: WINTERMUTE_HOST,
        });
        return json({ ok: true, role: "owner" }, 200, [
          await buildPasskeySessionCookie("owner", ownerMatch.id),
          CLEAR_CHALLENGE_COOKIE,
        ]);
      }

      // 2. Check Unified Guests allowed on wintermute.fatal3rr.com
      const guestMatch = guests.find((g) => g.id === credId);
      if (
        !guestMatch ||
        guestMatch.revoked ||
        !Array.isArray(guestMatch.allowedHosts) ||
        !guestMatch.allowedHosts.includes(WINTERMUTE_HOST)
      ) {
        return json({ error: "This passkey does not have active access to Wintermute." }, 403);
      }

      const result = await verifyAuthenticationResponse({
        response: responseObj,
        expectedChallenge,
        expectedOrigin: WINTERMUTE_ORIGIN,
        expectedRPID: RP_ID,
        requireUserVerification: true,
        credential: {
          id: guestMatch.id,
          publicKey: isoBase64URL.toBuffer(guestMatch.publicKey),
          counter: guestMatch.counter,
          transports: guestMatch.transports,
        },
      }).catch((err: Error) => ({ verified: false as const, error: err.message }));

      if (!result.verified || !("authenticationInfo" in result)) {
        return json({ error: "error" in result ? result.error : "Sign-in failed." }, 403);
      }

      guestMatch.counter = result.authenticationInfo.newCounter;
      guestMatch.lastUsed = new Date().toISOString();
      guestMatch.lastHost = WINTERMUTE_HOST;
      await savePrivateJson(GUESTS_BLOB, guests);
      await appendAudit({
        action: "passkey.login",
        actor: guestMatch.label,
        target: guestMatch.label,
        host: WINTERMUTE_HOST,
      });

      return json({ ok: true, role: "guest" }, 200, [
        await buildPasskeySessionCookie("guest", guestMatch.id),
        CLEAR_CHALLENGE_COOKIE,
      ]);
    }

    default:
      return json({ error: "Unknown action" }, 400);
  }
}
