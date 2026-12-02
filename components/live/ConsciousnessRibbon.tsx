"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLiveStore } from "@/lib/live-store";
import { useViewportStore } from "@/lib/viewport-store";
import { useHudColor } from "@/components/ui/hud-theme";

const WORKSPACE_BADGE: Record<string, { label: string; color: string }> = {
  reflection: { label: "DMN · REFLECTION", color: "#a78bfa" },
  conversation: { label: "CEN · CONVERSATION", color: "#34d399" },
  idle: { label: "QUIET AWARENESS", color: "#64748b" },
  sleep: { label: "NREM CONSOLIDATION", color: "#60a5fa" },
};

export default function ConsciousnessRibbon() {
  const c = useHudColor();
  const [collapsed, setCollapsed] = useState(false);

  const lastThoughtTick = useLiveStore((s) => s.lastThoughtTick);
  const phenomenalBinding = useLiveStore((s) => s.phenomenalBinding);
  const circadianState = useLiveStore((s) => s.circadianState);
  const thoughtLoopPulse = useLiveStore((s) => s.thoughtLoopPulse);
  const mollyAwake = useLiveStore((s) => s.mollyAwake);
  const simulationActive = useViewportStore((s) => s.simulationActive);

  const thoughtText = lastThoughtTick?.unresolved_thought;
  const workspaceMode = phenomenalBinding?.workspace_mode ?? (mollyAwake ? "reflection" : "idle");
  const wsBadge = WORKSPACE_BADGE[workspaceMode] ?? WORKSPACE_BADGE.idle;
  const coherence = phenomenalBinding?.global_coherence;

  if (!mollyAwake && !simulationActive && !thoughtText) {
    return null;
  }

  return (
    <div className="pointer-events-none flex justify-center w-full px-4">
      <AnimatePresence mode="wait">
        {collapsed ? (
          <motion.button
            key="pill"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            onClick={() => setCollapsed(false)}
            className="pointer-events-auto wm-glass-subtle px-3 py-1 rounded-full flex items-center gap-2 text-[10px] font-mono tracking-wider transition-all hover:brightness-125"
            style={{ border: `1px solid ${c(0.22)}`, color: c(0.85) }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{
                backgroundColor: wsBadge.color,
                boxShadow: `0 0 8px ${wsBadge.color}`,
              }}
            />
            <span>INNER STREAM</span>
          </motion.button>
        ) : (
          <motion.div
            key="ribbon"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
            className="pointer-events-auto wm-glass-subtle rounded-xl px-4 py-2 max-w-xl w-full relative overflow-hidden"
            style={{
              border: `1px solid ${c(0.2)}`,
            }}
          >
            {/* Subtle glowing top pulse line tied to Molly's 5s thought-loop heartbeat */}
            <div
              className="absolute top-0 left-0 right-0 h-[1.5px] transition-opacity duration-300"
              style={{
                background: `linear-gradient(90deg, transparent, ${wsBadge.color}, ${c(0.9)}, transparent)`,
                opacity: 0.25 + thoughtLoopPulse * 0.75,
              }}
            />

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="relative flex items-center justify-center w-2.5 h-2.5 shrink-0">
                  {thoughtLoopPulse > 0.2 && (
                    <span
                      className="absolute inset-0 rounded-full wm-pulse-ring"
                      style={{ backgroundColor: wsBadge.color }}
                    />
                  )}
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      backgroundColor: wsBadge.color,
                      boxShadow: `0 0 8px ${wsBadge.color}`,
                    }}
                  />
                </span>
                <span
                  className="text-[9px] font-mono font-medium uppercase tracking-[0.14em]"
                  style={{ color: wsBadge.color }}
                >
                  {wsBadge.label}
                </span>
                {coherence !== undefined && (
                  <span className="text-[9px] font-mono text-neutral-500 tabular-nums">
                    · γ {(coherence * 100).toFixed(0)}%
                  </span>
                )}
                {circadianState && (
                  <span className="text-[9px] font-mono text-neutral-500 hidden sm:inline tabular-nums">
                    · CT {circadianState.circadian_time_hours.toFixed(1)}h
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {lastThoughtTick?.impulse && (
                  <span
                    className="text-[8px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded"
                    style={{
                      color: c(0.95),
                      background: c(0.12),
                      border: `1px solid ${c(0.28)}`,
                    }}
                  >
                    IMPULSE
                  </span>
                )}
                <button
                  onClick={() => setCollapsed(true)}
                  title="Collapse thought ribbon"
                  className="text-neutral-500 hover:text-neutral-200 transition-colors p-0.5"
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="18 15 12 9 6 15" />
                  </svg>
                </button>
              </div>
            </div>

            {thoughtText && (
              <AnimatePresence mode="wait">
                <motion.p
                  key={thoughtText}
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.35 }}
                  className="font-serif-thought italic text-[15px] leading-snug text-slate-200/90 mt-1 line-clamp-2"
                >
                  &ldquo;{thoughtText}&rdquo;
                </motion.p>
              </AnimatePresence>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
