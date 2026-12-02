"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { signOut } from "next-auth/react";
import { useLiveStore } from "@/lib/live-store";
import { useViewportStore } from "@/lib/viewport-store";
import { useHudColor } from "@/components/ui/hud-theme";
import HudFrame from "@/components/ui/HudFrame";
import CommandModal from "./CommandModal";
import type { CommandType } from "@/lib/kv";

function TopBarButton({
  label,
  active,
  onClick,
  title,
  accent,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  title?: string;
  accent?: string;
}) {
  const c = useHudColor();
  return (
    <button
      onClick={onClick}
      title={title}
      className="px-2.5 py-1 text-[10px] font-mono font-medium transition-all duration-150 rounded-md border"
      style={
        active
          ? {
              background: accent ? `${accent}1c` : c(0.14),
              color: accent ?? "#f1f5f9",
              borderColor: accent ? `${accent}55` : c(0.35),
              boxShadow: accent ? `0 0 10px ${accent}25` : `0 0 10px ${c(0.14)}`,
            }
          : {
              background: "rgba(255,255,255,0.02)",
              color: "rgba(148, 163, 184, 0.78)",
              borderColor: "rgba(255, 255, 255, 0.07)",
            }
      }
    >
      {label}
    </button>
  );
}

function RateSparkline({ rate }: { rate: number }) {
  const c = useHudColor();
  const [samples, setSamples] = useState<number[]>(() => new Array(18).fill(0));

  useEffect(() => {
    setSamples((prev) => [...prev.slice(1), rate]);
  }, [rate]);

  const max = Math.max(4, ...samples);
  const w = 44;
  const h = 14;
  const pts = samples
    .map((v, i) => {
      const x = (i / (samples.length - 1)) * w;
      const y = h - 1.5 - (v / max) * (h - 3);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      <polyline
        fill="none"
        stroke={c(0.85)}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

type MollyState = "awake" | "asleep" | "unknown";

const VM_POLL_INTERVAL_MS = 10_000;
const STALE_THRESHOLD_MS = 90_000;

interface VMStatusResponse {
  status: {
    molly_active: string;
    docker: string;
    timestamp: string;
  } | null;
}

function useMollyState(): { state: MollyState; loading: boolean } {
  const [state, setState] = useState<MollyState>("unknown");
  const [loading, setLoading] = useState(true);
  const mollyAwake = useLiveStore((s) => s.mollyAwake);
  const connected = useLiveStore((s) => s.connected);

  const poll = useCallback(async () => {
    try {
      const res = await fetch("/api/vm-status");
      if (!res.ok) return;
      const data: VMStatusResponse = await res.json();

      setState((prev) => {
        if (!data.status) return prev;
        const age = Date.now() - new Date(data.status.timestamp).getTime();
        if (age > STALE_THRESHOLD_MS) return prev;
        if (data.status.molly_active === "active") return "awake";
        if (data.status.molly_active === "inactive") return "asleep";
        return prev;
      });
    } catch {
      /* network failure — keep last known state */
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    poll();
    const id = setInterval(poll, VM_POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [poll]);

  useEffect(() => {
    if (state === "unknown" && mollyAwake && connected) {
      setState("awake");
    }
  }, [state, mollyAwake, connected]);

  return { state, loading };
}

function ConfirmCommandModal({
  command,
  onConfirm,
  onCancel,
}: {
  command: CommandType;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const c = useHudColor();
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const label = command === "wake" ? "Wake" : "Sleep";
  const accentColor = command === "wake" ? "#22c55e" : "#f59e0b";
  const valid = input.toLowerCase().trim() === "confirm";

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-md" onClick={onCancel} />
      <HudFrame variant="detail-3" className="relative w-full max-w-sm mx-4 p-0">
        <div className="px-5 pt-5 pb-4">
          <div className="flex items-center gap-2.5 mb-4">
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                backgroundColor: accentColor,
                boxShadow: `0 0 8px ${accentColor}80`,
              }}
            />
            <span
              className="text-[11px] font-mono font-medium tracking-[0.12em] uppercase"
              style={{ color: c(0.85) }}
            >
              Confirm {label}
            </span>
          </div>
          <p className="text-[12px] leading-relaxed mb-4 text-slate-300/80">
            Are you absolutely sure you want to initiate the{" "}
            <strong style={{ color: accentColor }}>{label}</strong> sequence? Type{" "}
            <span className="font-mono" style={{ color: c(0.9) }}>
              confirm
            </span>{" "}
            below to continue.
          </p>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && valid) onConfirm();
            }}
            placeholder="Type confirm..."
            className="w-full px-3 py-2 text-[12px] font-mono bg-black/30 rounded-md outline-none transition-colors"
            style={{
              border: `1px solid ${valid ? accentColor + "70" : c(0.2)}`,
              color: "rgba(226, 232, 240, 0.95)",
            }}
          />
        </div>
        <div
          className="flex items-center justify-end gap-2 px-5 py-3"
          style={{ borderTop: `1px solid ${c(0.12)}` }}
        >
          <button
            onClick={onCancel}
            className="px-4 py-1.5 text-[10px] font-mono font-medium uppercase tracking-wider rounded-md transition-all text-neutral-400 hover:text-neutral-200 border border-white/10 hover:border-white/20"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!valid}
            className="px-4 py-1.5 text-[10px] font-mono font-medium uppercase tracking-wider rounded-md transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              background: valid ? accentColor + "20" : "transparent",
              color: valid ? accentColor : "rgba(163, 163, 163, 0.4)",
              border: `1px solid ${valid ? accentColor + "50" : "rgba(255,255,255,0.08)"}`,
            }}
          >
            Confirm
          </button>
        </div>
      </HudFrame>
    </div>
  );
}

function MollyControls({
  state,
  loading,
  onCommand,
}: {
  state: MollyState;
  loading: boolean;
  onCommand: (command: CommandType) => void;
}) {
  const [confirming, setConfirming] = useState<CommandType | null>(null);

  if (loading) {
    return <span className="text-[10px] font-mono text-neutral-600 animate-pulse px-1">···</span>;
  }

  const command: CommandType = state === "awake" ? "sleep" : "wake";
  const isWake = command === "wake";

  return (
    <>
      <button
        onClick={() => setConfirming(command)}
        className={`px-2 py-1 text-[10px] font-mono font-medium border rounded-md transition-all ${
          isWake
            ? "text-emerald-400/85 hover:text-emerald-300 bg-emerald-500/[0.06] hover:bg-emerald-500/[0.14] border-emerald-500/25"
            : "text-amber-400/85 hover:text-amber-300 bg-amber-500/[0.06] hover:bg-amber-500/[0.14] border-amber-500/25"
        }`}
      >
        {isWake ? "Wake" : "Sleep"}
      </button>
      {confirming && (
        <ConfirmCommandModal
          command={confirming}
          onConfirm={() => {
            setConfirming(null);
            onCommand(confirming);
          }}
          onCancel={() => setConfirming(null)}
        />
      )}
    </>
  );
}

export default function LiveTopBar({
  atlasOpen,
  onToggleAtlas,
  architectureOpen,
  onToggleArchitecture,
  onOpenSearch,
}: {
  atlasOpen: boolean;
  onToggleAtlas: () => void;
  architectureOpen: boolean;
  onToggleArchitecture: () => void;
  onOpenSearch: () => void;
}) {
  const c = useHudColor();
  const eventsPerSecond = useLiveStore((s) => s.eventsPerSecond);
  const emotionalState = useLiveStore((s) => s.emotionalState);
  const lastThoughtTick = useLiveStore((s) => s.lastThoughtTick);
  const connected = useLiveStore((s) => s.connected);

  const leftRailOpen = useViewportStore((s) => s.leftRailOpen);
  const rightRailOpen = useViewportStore((s) => s.rightRailOpen);
  const zenMode = useViewportStore((s) => s.zenMode);
  const simulationActive = useViewportStore((s) => s.simulationActive);
  const toggleLeftRail = useViewportStore((s) => s.toggleLeftRail);
  const toggleRightRail = useViewportStore((s) => s.toggleRightRail);
  const toggleZenMode = useViewportStore((s) => s.toggleZenMode);
  const toggleSimulation = useViewportStore((s) => s.toggleSimulation);

  const { state: mollyState, loading: mollyLoading } = useMollyState();
  const [activeCommand, setActiveCommand] = useState<CommandType | null>(null);

  const handleCommand = useCallback(async (command: CommandType) => {
    setActiveCommand(command);
    try {
      await fetch("/api/commands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command }),
      });
    } catch {
      /* modal will show timeout if watcher never responds */
    }
  }, []);

  const moodLabel = emotionalState?.mood ?? "Standby";
  const moodValence = emotionalState?.valence ?? 0;
  const moodColor =
    moodValence > 0.25 ? "#34d399" : moodValence < -0.25 ? "#f87171" : "#fbbf24";

  const isSim = simulationActive && !connected;
  const dotColor = isSim
    ? "#a78bfa"
    : mollyState === "awake"
      ? "#22c55e"
      : mollyState === "asleep"
        ? "#ef4444"
        : "#f59e0b";

  const statusLabel = isSim
    ? "SIMULATED"
    : mollyState === "awake"
      ? "ONLINE"
      : mollyState === "asleep"
        ? "SLEEPING"
        : "STANDBY";

  return (
    <>
      <header
        className="wm-glass rounded-xl w-full px-3.5 py-2 flex items-center justify-between gap-3"
        style={{ border: `1px solid ${c(0.22)}` }}
      >
        {/* Left: Brand & Consciousness Status */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="relative flex items-center justify-center w-3 h-3">
              {(mollyState === "awake" || isSim) && (
                <span
                  className="absolute inset-0 rounded-full wm-pulse-ring"
                  style={{ backgroundColor: dotColor }}
                />
              )}
              <span
                className="w-2 h-2 rounded-full transition-colors duration-300"
                style={{
                  backgroundColor: dotColor,
                  boxShadow: `0 0 10px ${dotColor}`,
                }}
              />
            </span>
            <div className="flex items-baseline gap-1.5">
              <span
                className="text-[11px] font-mono font-semibold tracking-[0.18em] uppercase"
                style={{ color: c(0.95) }}
              >
                WINTERMUTE
              </span>
              <span className="text-[10px] font-mono text-neutral-600">{"//"}</span>
              <span className="text-[10px] font-mono tracking-[0.14em] text-slate-300 uppercase">
                MOLLY
              </span>
            </div>
          </div>

          <span
            className="text-[9px] font-mono font-medium uppercase tracking-[0.14em] px-1.5 py-0.5 rounded"
            style={{
              color: dotColor,
              background: `${dotColor}15`,
              border: `1px solid ${dotColor}35`,
            }}
          >
            {statusLabel}
          </span>
        </div>

        {/* Center: Live Telemetry Strip */}
        <div className="hidden lg:flex items-center gap-3.5 shrink-0">
          <div className="flex items-center gap-2">
            <RateSparkline rate={eventsPerSecond} />
            <div className="flex items-baseline gap-1">
              <span
                className="text-[11px] font-mono font-medium tabular-nums"
                style={{ color: c(0.95) }}
              >
                {eventsPerSecond.toFixed(1)}
              </span>
              <span className="text-[9px] font-mono text-neutral-500">EV/S</span>
            </div>
          </div>

          {lastThoughtTick && (
            <>
              <div className="w-px h-3.5 bg-white/[0.08]" />
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-mono text-neutral-500 uppercase">Mood</span>
                <span className="text-[11px] font-medium capitalize" style={{ color: moodColor }}>
                  {moodLabel}
                </span>
              </div>
              <div className="w-px h-3.5 bg-white/[0.08]" />
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-mono text-neutral-500 uppercase">Energy</span>
                <div className="w-12 h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.round((lastThoughtTick.energy ?? 0) * 100)}%`,
                      background: "linear-gradient(90deg, #818cf8, #c084fc)",
                    }}
                  />
                </div>
                <span className="text-[10.5px] font-mono tabular-nums text-purple-300">
                  {((lastThoughtTick.energy ?? 0) * 100).toFixed(0)}%
                </span>
              </div>
            </>
          )}
        </div>

        {/* Right: Controls & Navigation */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Synthetic Simulation Mode toggle */}
          {!connected && (
            <TopBarButton
              label={simulationActive ? "Sim · ON" : "Simulate"}
              active={simulationActive}
              accent="#a78bfa"
              onClick={toggleSimulation}
              title="Toggle synthetic neural telemetry simulation when VM is offline"
            />
          )}

          <MollyControls state={mollyState} loading={mollyLoading} onCommand={handleCommand} />

          <div className="w-px h-3.5 bg-white/[0.08] mx-0.5" />

          {/* Command Palette trigger */}
          <button
            onClick={onOpenSearch}
            title="Neural Command Palette (⌘K)"
            className="px-2 py-1 text-[10px] font-mono text-slate-400 hover:text-white bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] rounded-md transition-all flex items-center gap-1.5"
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <kbd className="text-[8.5px] px-1 py-px rounded bg-white/[0.05] text-slate-400">⌘K</kbd>
          </button>

          <div className="w-px h-3.5 bg-white/[0.08] mx-0.5" />

          {/* Drawer & Rail Toggles */}
          <TopBarButton label="Atlas" active={atlasOpen} onClick={onToggleAtlas} />
          <TopBarButton label="Arch" active={architectureOpen} onClick={onToggleArchitecture} title="Computational Architecture Sheet" />

          {/* Panel Layout Icons */}
          <div className="flex items-center gap-0.5 bg-white/[0.025] border border-white/[0.07] rounded-md p-0.5">
            <button
              onClick={toggleLeftRail}
              title="Toggle Left Telemetry Rail"
              className="w-6 h-6 rounded flex items-center justify-center transition-all"
              style={{
                color: leftRailOpen ? c(0.95) : "rgba(148,163,184,0.45)",
                background: leftRailOpen ? c(0.14) : "transparent",
              }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <line x1="9" y1="3" x2="9" y2="21" />
              </svg>
            </button>
            <button
              onClick={toggleZenMode}
              title="Zen Fullscreen Brain Mode (H)"
              className="w-6 h-6 rounded flex items-center justify-center transition-all"
              style={{
                color: zenMode ? "#f8fafc" : "rgba(148,163,184,0.5)",
                background: zenMode ? c(0.22) : "transparent",
              }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
              </svg>
            </button>
            <button
              onClick={toggleRightRail}
              title="Toggle Right Telemetry Rail"
              className="w-6 h-6 rounded flex items-center justify-center transition-all"
              style={{
                color: rightRailOpen ? c(0.95) : "rgba(148,163,184,0.45)",
                background: rightRailOpen ? c(0.14) : "transparent",
              }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <line x1="15" y1="3" x2="15" y2="21" />
              </svg>
            </button>
          </div>

          <div className="w-px h-3.5 bg-white/[0.08] mx-0.5 hidden xl:block" />

          <a
            href="/about"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden xl:inline-block px-2 py-1 text-[10px] font-mono text-neutral-500 hover:text-slate-200 transition-colors"
          >
            About
          </a>
          <button
            onClick={async () => {
              try {
                await fetch("/api/passkey?a=logout", { method: "POST" });
              } catch {
                /* ignore */
              }
              try {
                await signOut({ redirect: false });
              } catch {
                /* ignore */
              }
              const isPasskeyHost = window.location.hostname.endsWith(".fatal3rr.com");
              window.location.href = isPasskeyHost ? "/_auth/" : "/login";
            }}
            className="px-2 py-1 text-[10px] font-mono text-neutral-500 hover:text-red-400 transition-colors"
          >
            Logout
          </button>
        </div>
      </header>

      {activeCommand && (
        <CommandModal
          command={activeCommand}
          onClose={() => setActiveCommand(null)}
        />
      )}
    </>
  );
}
