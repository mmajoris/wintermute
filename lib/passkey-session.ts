// Signed HMAC-SHA256 cookies (Web Crypto, Edge & Node compatible) for wintermute.fatal3rr.com.
// Host-only cookie (no Domain attribute) so sessions never leak across subdomains.

export const WINTERMUTE_HOST = process.env.WINTERMUTE_HOST || "wintermute.fatal3rr.com";
export const WINTERMUTE_ORIGIN = `https://${WINTERMUTE_HOST}`;
// Passkeys bind to RP ID fatal3rr.com so Mike's owner passkey & unified guest invites work across *.fatal3rr.com.
export const RP_ID = "fatal3rr.com";
export const SESSION_COOKIE = "wintermute_session";
export const CHALLENGE_COOKIE = "wintermute_challenge";
export const OWNER_SESSION_DAYS = 30;
export const GUEST_SESSION_DAYS = 14;

export type PasskeySessionRole = "owner" | "guest";

export interface PasskeySessionInfo {
  expires: number;
  role: PasskeySessionRole;
  passkeyId: string;
}

const enc = new TextEncoder();

async function hmacKey(): Promise<CryptoKey> {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set");
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function toB64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export async function signToken(payload: string): Promise<string> {
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(), enc.encode(payload));
  return `${payload}.${toB64url(new Uint8Array(sig))}`;
}

export async function unsignToken(token: string | null | undefined): Promise<string | null> {
  if (!token) return null;
  const i = token.lastIndexOf(".");
  if (i <= 0) return null;
  const payload = token.slice(0, i);
  try {
    const ok = await crypto.subtle.verify(
      "HMAC",
      await hmacKey(),
      fromB64url(token.slice(i + 1)),
      enc.encode(payload),
    );
    return ok ? payload : null;
  } catch {
    return null;
  }
}

export function readCookieHeader(cookieHeader: string | null | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq) === name) {
      return decodeURIComponent(part.slice(eq + 1));
    }
  }
  return null;
}

export async function parsePasskeySession(
  cookieHeader: string | null | undefined,
): Promise<PasskeySessionInfo | null> {
  if (!process.env.SESSION_SECRET) return null;
  const raw = readCookieHeader(cookieHeader, SESSION_COOKIE);
  const p = await unsignToken(raw);
  if (!p?.startsWith("w:")) return null;
  const parts = p.split(":");
  const expires = Number(parts[1]);
  const role: PasskeySessionRole = parts[2] === "owner" ? "owner" : "guest";
  const passkeyId = parts[3] || "";
  if (!Number.isFinite(expires) || expires <= Date.now() || !passkeyId) return null;
  return { expires, role, passkeyId };
}

export async function buildPasskeySessionCookie(
  role: PasskeySessionRole,
  passkeyId: string,
): Promise<string> {
  const days = role === "owner" ? OWNER_SESSION_DAYS : GUEST_SESSION_DAYS;
  const exp = Date.now() + days * 86_400_000;
  const token = await signToken(`w:${exp}:${role}:${passkeyId}`);
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${days * 86_400}`;
}

export const CLEAR_PASSKEY_SESSION_COOKIE = `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

export async function buildChallengeCookie(
  kind: "reg" | "login",
  challenge: string,
): Promise<string> {
  const token = await signToken(`c:${kind}:${challenge}:${Date.now() + 5 * 60_000}`);
  return `${CHALLENGE_COOKIE}=${encodeURIComponent(token)}; Path=/api/passkey; HttpOnly; Secure; SameSite=Strict; Max-Age=300`;
}

export async function takeChallengeCookie(
  cookieHeader: string | null | undefined,
  kind: "reg" | "login",
): Promise<string | null> {
  const p = await unsignToken(readCookieHeader(cookieHeader, CHALLENGE_COOKIE));
  const m = p?.match(/^c:(reg|login):([^:]+):(\d+)$/);
  return m && m[1] === kind && Number(m[3]) > Date.now() ? m[2] : null;
}

export const CLEAR_CHALLENGE_COOKIE = `${CHALLENGE_COOKIE}=; Path=/api/passkey; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
