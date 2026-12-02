"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";

interface InviteCheckResult {
  valid: boolean;
  label?: string;
  landingPath?: string;
  maxUses?: number;
}

function safeNextPath(raw: string | null): string {
  if (
    !raw ||
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.startsWith("/_auth") ||
    raw.startsWith("/auth")
  ) {
    return "/live";
  }
  return raw;
}

function PasskeyGateInner() {
  const searchParams = useSearchParams();
  const invite = searchParams.get("invite");
  const revoked = searchParams.get("revoked");
  const nextUrl = safeNextPath(searchParams.get("next"));

  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    revoked ? "Your access session expired or was revoked." : "",
  );
  const [inviteInfo, setInviteInfo] = useState<InviteCheckResult | null>(null);
  const [guestName, setGuestName] = useState("");

  async function callPasskey(action: string, body: Record<string, unknown> = {}) {
    const res = await fetch(`/api/passkey?a=${encodeURIComponent(action)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        if (invite) {
          const chk = (await callPasskey("invite-check", { invite })) as InviteCheckResult;
          if (active) setInviteInfo(chk);
        } else {
          const st = (await callPasskey("status")) as { signedIn?: boolean };
          if (active && st.signedIn) {
            window.location.replace(nextUrl);
            return;
          }
        }
      } catch {
        if (active && invite) setInviteInfo({ valid: false });
      } finally {
        if (active) setChecking(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [invite, nextUrl]);

  const isEnrolling = Boolean(invite && inviteInfo?.valid);
  const isInvalidInvite = Boolean(invite && inviteInfo && !inviteInfo.valid);

  async function handleAction() {
    setError("");
    setBusy(true);
    try {
      if (isEnrolling && invite) {
        const optionsJSON = await callPasskey("register-options", { invite });
        const response = await startRegistration({ optionsJSON });
        const res = (await callPasskey("register-verify", {
          invite,
          response,
          guestName: guestName.trim() || undefined,
        })) as { landingPath?: string };
        window.location.replace(res.landingPath || inviteInfo?.landingPath || "/live");
      } else {
        const optionsJSON = await callPasskey("login-options");
        const response = await startAuthentication({ optionsJSON });
        await callPasskey("login-verify", { response });
        window.location.replace(nextUrl);
      }
    } catch (err) {
      const e = err as Error;
      setError(e.name === "NotAllowedError" ? "Passkey prompt cancelled." : e.message);
      setBusy(false);
    }
  }

  return (
    <main
      className="relative min-h-screen w-full flex items-center justify-center px-4 py-12 overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse 65% 55% at 50% 42%, rgba(0, 212, 235, 0.11) 0%, rgba(99, 102, 241, 0.06) 40%, #030508 75%)",
      }}
    >
      {/* Subtle architectural coordinate grid */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(0,212,235,0.7) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,235,0.7) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

      <div
        className="relative w-full max-w-md rounded-2xl wm-glass p-8 overflow-hidden"
        style={{
          border: "1px solid rgba(0, 212, 235, 0.24)",
          boxShadow: "0 24px 64px rgba(0,0,0,0.72), 0 0 42px rgba(0, 212, 235, 0.08)",
        }}
      >
        {/* Top glowing neural accent bar */}
        <div
          className="absolute top-0 left-0 right-0 h-[2px]"
          style={{
            background: "linear-gradient(90deg, transparent, rgba(0,212,235,0.85), rgba(129,140,248,0.8), transparent)",
          }}
        />

        {/* Header badges */}
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em]"
            style={{
              background: "rgba(0, 212, 235, 0.1)",
              border: "1px solid rgba(0, 212, 235, 0.28)",
              color: "#67e8f9",
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
            Passkey Protected
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
            fatal3rr.com
          </span>
        </div>

        {/* Emblem */}
        <div className="mt-7 flex items-center gap-3.5">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-xl shrink-0"
            style={{
              background: "rgba(0, 212, 235, 0.08)",
              border: "1px solid rgba(0, 212, 235, 0.25)",
              color: "#22d3ee",
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
              <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
              <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
              <path d="M2 12a10 10 0 0 1 18-6" />
              <path d="M2 16h.01" />
              <path d="M21.8 16c.2-2 .131-5.354 0-6" />
              <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
              <path d="M8.65 22c.21-.66.45-1.32.57-2" />
              <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
            </svg>
          </div>
          <div>
            <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-cyan-400/80">
              {"WINTERMUTE // MOLLY"}
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-white mt-0.5">
              {isInvalidInvite
                ? "Invite Unavailable"
                : isEnrolling
                  ? `Welcome, ${inviteInfo?.label}`
                  : "Neural Interface Access"}
            </h1>
          </div>
        </div>

        <p className="mt-4 text-[13px] leading-relaxed text-slate-400">
          {isInvalidInvite
            ? "This passkey invite link has expired, was revoked, or has already been used. Ask Mike for a fresh link."
            : isEnrolling
              ? "Enroll your Touch ID, Face ID, or security key to unlock Wintermute's real-time brain interface."
              : "Protected by your fatal3rr.com passkey. Authenticate with Touch ID, Face ID, or your security key to enter."}
        </p>

        {isEnrolling && (inviteInfo?.maxUses ?? 1) > 1 && (
          <div className="mt-5">
            <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
              Your Name / Device (optional)
            </label>
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              maxLength={32}
              placeholder="e.g. MacBook Pro"
              className="mt-1.5 w-full rounded-xl bg-black/35 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 outline-none transition-colors"
              style={{ border: "1px solid rgba(0, 212, 235, 0.22)" }}
            />
          </div>
        )}

        <button
          type="button"
          onClick={handleAction}
          disabled={checking || busy || isInvalidInvite}
          className="mt-6 w-full py-3 px-5 rounded-xl font-mono text-xs font-semibold uppercase tracking-[0.14em] transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          style={{
            background: "linear-gradient(135deg, rgba(0, 212, 235, 0.92), rgba(56, 189, 248, 0.92))",
            color: "#030712",
            boxShadow: "0 0 24px rgba(0, 212, 235, 0.32)",
          }}
        >
          {checking
            ? "Verifying Session..."
            : busy
              ? "Waiting for Passkey..."
              : isInvalidInvite
                ? "Invite Expired"
                : isEnrolling
                  ? "Create Passkey & Enter"
                  : "Sign in with Passkey"}
        </button>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed text-rose-200"
            style={{
              background: "rgba(244, 63, 94, 0.1)",
              border: "1px solid rgba(244, 63, 94, 0.32)",
            }}
          >
            {error}
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-white/[0.07] flex items-center justify-between font-mono text-[10px] text-slate-500">
          <span>RP ID: fatal3rr.com</span>
          <a
            href="https://admin.fatal3rr.com"
            className="text-cyan-400/80 hover:text-cyan-300 transition-colors"
          >
            Manage access →
          </a>
        </div>
      </div>
    </main>
  );
}

export default function PasskeyAuthPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen w-full flex items-center justify-center font-mono text-xs text-cyan-400/70"
          style={{ background: "#030508" }}
        >
          INITIALIZING PASSKEY GATE...
        </div>
      }
    >
      <PasskeyGateInner />
    </Suspense>
  );
}
