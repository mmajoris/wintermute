"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { signOut } from "next-auth/react";
import { useLiveStore } from "@/lib/live-store";
import { useViewportStore } from "@/lib/viewport-store";
import { synthesizeClinicalAssessment } from "@/lib/clinical-synthesis";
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
      className="px-2.5 py-1 text-[10px] font-mono font-medium transition-all duration-150 rounded-md border cursor-pointer"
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

type AcquisitionState = "awake" | "asleep" | "unknown";

const VM_POLL_INTERVAL_MS = 10_000;
const STALE_THRESHOLD_MS = 90_000;

interface VMStatusResponse {
  status: {
    molly_active: string;
    docker: string;
    timestamp: string;
  } | null;
}

function useAcquisitionState(): { state: AcquisitionState; loading: boolean } {
  const [state, setState] = useState<AcquisitionState>("unknown");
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
  const label = command === "wake" ? "Start Acquisition" : "Standby / Sleep";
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
            Are you sure you want to initiate the{" "}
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

  const connected = useLiveStore((s) => s.connected);
  const mollyAwake = useLiveStore((s) => s.mollyAwake);
  const oscillationState = useLiveStore((s) => s.oscillationState);
  const phenomenalBinding = useLiveStore((s) => s.phenomenalBinding);
  const networkSwitch = useLiveStore((s) => s.networkSwitch);
  const circadianState = useLiveStore((s) => s.circadianState);
  const autonomicBalance = useLiveStore((s) => s.autonomicBalance);
  const hpaAxisState = useLiveStore((s) => s.hpaAxisState);
  const neurochemistryState = useLiveStore((s) => s.neurochemistryState);
  const dopamineState = useLiveStore((s) => s.dopamineState);
  const dopamineLevel = useLiveStore((s) => s.dopamineLevel);
  const affectCircuits = useLiveStore((s) => s.affectCircuits);
  const emotionalState = useLiveStore((s) => s.emotionalState);
  const accState = useLiveStore((s) => s.accState);
  const pfcRegulation = useLiveStore((s) => s.pfcRegulation);
  const bnstState = useLiveStore((s) => s.bnstState);
  const vigilanceState = useLiveStore((s) => s.vigilanceState);
  const cognitiveFatigue = useLiveStore((s) => s.cognitiveFatigue);
  const lastThalamicGate = useLiveStore((s) => s.lastThalamicGate);
  const homeostasisState = useLiveStore((s) => s.homeostasisState);

  const assessment = useMemo(
    () =>
      synthesizeClinicalAssessment({
        mollyAwake,
        oscillationState,
        phenomenalBinding,
        networkSwitch,
        circadianState,
        autonomicBalance,
        hpaAxisState,
        neurochemistryState,
        dopamineState,
        dopamineLevel,
        affectCircuits,
        emotionalState,
        accState,
        pfcRegulation,
        bnstState,
        vigilanceState,
        cognitiveFatigue,
        lastThalamicGate,
        homeostasisState,
      }),
    [
      mollyAwake,
      oscillationState,
      phenomenalBinding,
      networkSwitch,
      circadianState,
      autonomicBalance,
      hpaAxisState,
      neurochemistryState,
      dopamineState,
      dopamineLevel,
      affectCircuits,
      emotionalState,
      accState,
      pfcRegulation,
      bnstState,
      vigilanceState,
      cognitiveFatigue,
      lastThalamicGate,
      homeostasisState,
    ],
  );

  const leftRailOpen = useViewportStore((s) => s.leftRailOpen);
  const rightRailOpen = useViewportStore((s) => s.rightRailOpen);
  const zenMode = useViewportStore((s) => s.zenMode);
  const simulationActive = useViewportStore((s) => s.simulationActive);
  const toggleLeftRail = useViewportStore((s) => s.toggleLeftRail);
  const toggleRightRail = useViewportStore((s) => s.toggleRightRail);
  const toggleZenMode = useViewportStore((s) => s.toggleZenMode);
  const toggleSimulation = useViewportStore((s) => s.toggleSimulation);

  const { state: acqState, loading: acqLoading } = useAcquisitionState();
  const [activeCommand, setActiveCommand] = useState<CommandType | null>(null);
  const [confirmingCmd, setConfirmingCmd] = useState<CommandType | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [menuOpen]);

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

  const isPlayback = simulationActive && !connected;
  const dotColor = isPlayback
    ? "#38bdf8"
    : acqState === "awake" || mollyAwake
      ? "#22c55e"
      : acqState === "asleep"
        ? "#60a5fa"
        : "#f59e0b";

  const statusLabel = isPlayback
    ? "PLAYBACK"
    : acqState === "awake" || mollyAwake
      ? "ACQUIRING"
      : acqState === "asleep"
        ? "SLEEP"
        : "STANDBY";

  const cortisolPct = Math.round(
    (hpaAxisState?.cortisol ?? neurochemistryState?.cortisol ?? 0) * 100,
  );
  const vagalPct = Math.round(
    (autonomicBalance?.vagal_tone ?? autonomicBalance?.parasympathetic_tone ?? 0.65) * 100,
  );

  const nextPowerCmd: CommandType = acqState === "awake" ? "sleep" : "wake";

  return (
    <>
      <header
        className="wm-glass rounded-xl w-full px-3.5 py-2 flex items-center justify-between gap-3 relative"
        style={{ border: `1px solid ${c(0.22)}` }}
      >
        {/* Left: Clinical Telemetry Identity & Acquisition Status */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="relative flex items-center justify-center w-3 h-3">
              {(acqState === "awake" || mollyAwake || isPlayback) && (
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
              <span className="text-[10px] font-mono text-neutral-600">·</span>
              <span className="text-[10px] font-mono tracking-[0.14em] text-slate-300 uppercase">
                NEUROTELEMETRY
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

        {/* Center: Live Clinical Neurophysiology Telemetry Strip */}
        <div className="hidden lg:flex items-center gap-3 shrink-0 font-mono">
          <div className="flex items-center gap-1.5">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: assessment.vigilanceColor }}
            />
            <span className="text-[10px] font-semibold" style={{ color: assessment.vigilanceColor }}>
              {assessment.vigilanceCode}
            </span>
            {mollyAwake && (
              <span className="text-[10px] text-slate-300 tabular-nums">
                {assessment.qeeg.pdrHz.toFixed(1)} Hz
              </span>
            )}
          </div>

          <div className="w-px h-3.5 bg-white/[0.08]" />

          <div className="flex items-center gap-1.5">
            <span className="text-[9px] text-neutral-500 uppercase">NET</span>
            <span className="text-[10px] font-semibold" style={{ color: assessment.networkColor }}>
              {assessment.networkCode}
            </span>
          </div>

          {mollyAwake && (
            <>
              <div className="w-px h-3.5 bg-white/[0.08]" />
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] text-neutral-500 uppercase">VAGAL</span>
                <span className="text-[10px] tabular-nums" style={{ color: assessment.autonomicColor }}>
                  {vagalPct}%
                </span>
              </div>

              <div className="w-px h-3.5 bg-white/[0.08]" />
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] text-neutral-500 uppercase">CORT</span>
                <span
                  className="text-[10px] tabular-nums"
                  style={{ color: assessment.stressColor }}
                >
                  {cortisolPct}%
                </span>
              </div>

              <div className="w-px h-3.5 bg-white/[0.08]" />
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] text-neutral-500 uppercase">E/I</span>
                <span className="text-[10px] text-amber-300 tabular-nums">
                  {assessment.qeeg.meanEiRatio.toFixed(2)}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Right: Clinical Views & Discreet Workstation Popover */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Command Palette trigger */}
          <button
            onClick={onOpenSearch}
            title="Neuroanatomy & Command Search (⌘K)"
            className="px-2 py-1 text-[10px] font-mono text-slate-400 hover:text-white bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] rounded-md transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <kbd className="text-[8.5px] px-1 py-px rounded bg-white/[0.05] text-slate-400">⌘K</kbd>
          </button>

          <div className="w-px h-3.5 bg-white/[0.08] mx-0.5" />

          {/* Drawer & Sheet Toggles */}
          <TopBarButton label="Atlas" active={atlasOpen} onClick={onToggleAtlas} title="Clinical Neuroanatomy Dossier" />
          <TopBarButton label="Circuits" active={architectureOpen} onClick={onToggleArchitecture} title="Functional Neuroanatomy Hierarchy" />

          {/* Panel Layout Icons */}
          <div className="flex items-center gap-0.5 bg-white/[0.025] border border-white/[0.07] rounded-md p-0.5">
            <button
              onClick={toggleLeftRail}
              title="Toggle Left Telemetry Rail"
              className="w-6 h-6 rounded flex items-center justify-center transition-all cursor-pointer"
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
              title="Fullscreen 3D Viewport (H)"
              className="w-6 h-6 rounded flex items-center justify-center transition-all cursor-pointer"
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
              className="w-6 h-6 rounded flex items-center justify-center transition-all cursor-pointer"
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

          {/* Discreet Workstation Controls Popover (Acquisition, Baseline Signal, Sign Out) */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              title="Workstation Controls"
              className="w-7 h-7 rounded-md flex items-center justify-center border border-white/[0.08] bg-white/[0.025] hover:bg-white/[0.08] text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>

            {menuOpen && (
              <div
                className="absolute right-0 mt-2 w-56 rounded-xl wm-glass p-2 z-50 space-y-1 shadow-2xl"
                style={{ border: `1px solid ${c(0.25)}` }}
              >
                <div className="px-2 py-1 text-[8.5px] font-mono uppercase tracking-[0.14em] text-slate-500">
                  Acquisition Workstation
                </div>

                {!connected && (
                  <button
                    onClick={() => {
                      toggleSimulation();
                      setMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-[10.5px] font-mono flex items-center justify-between hover:bg-white/[0.06] transition-colors cursor-pointer"
                    style={{ color: simulationActive ? "#38bdf8" : "#cbd5e1" }}
                  >
                    <span>Calibration Playback</span>
                    <span className="text-[9px] uppercase">
                      {simulationActive ? "ON" : "OFF"}
                    </span>
                  </button>
                )}

                {!acqLoading && (
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      setConfirmingCmd(nextPowerCmd);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-[10.5px] font-mono flex items-center justify-between hover:bg-white/[0.06] transition-colors cursor-pointer"
                    style={{ color: nextPowerCmd === "wake" ? "#34d399" : "#fbbf24" }}
                  >
                    <span>{nextPowerCmd === "wake" ? "Initiate Acquisition" : "Enter Standby / Sleep"}</span>
                    <span className="text-[9px] uppercase opacity-75">
                      {nextPowerCmd === "wake" ? "WAKE" : "SLEEP"}
                    </span>
                  </button>
                )}

                <div className="h-px bg-white/[0.07] my-1" />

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
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-[10.5px] font-mono text-rose-400/90 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  Lock Workstation (Sign Out)
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {confirmingCmd && (
        <ConfirmCommandModal
          command={confirmingCmd}
          onConfirm={() => {
            const cmd = confirmingCmd;
            setConfirmingCmd(null);
            handleCommand(cmd);
          }}
          onCancel={() => setConfirmingCmd(null)}
        />
      )}

      {activeCommand && (
        <CommandModal
          command={activeCommand}
          onClose={() => setActiveCommand(null)}
        />
      )}
    </>
  );
}
