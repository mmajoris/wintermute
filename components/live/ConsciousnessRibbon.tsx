"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLiveStore } from "@/lib/live-store";
import { useViewportStore } from "@/lib/viewport-store";
import { synthesizeClinicalAssessment } from "@/lib/clinical-synthesis";
import { useHudColor } from "@/components/ui/hud-theme";

export default function ConsciousnessRibbon() {
  const c = useHudColor();
  const [collapsed, setCollapsed] = useState(false);
  const [expandedNote, setExpandedNote] = useState(false);

  const mollyAwake = useLiveStore((s) => s.mollyAwake);
  const thoughtLoopPulse = useLiveStore((s) => s.thoughtLoopPulse);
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
  const simulationActive = useViewportStore((s) => s.simulationActive);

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

  if (!mollyAwake && !simulationActive) {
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
            className="pointer-events-auto wm-glass-subtle px-3 py-1 rounded-full flex items-center gap-2 text-[10px] font-mono tracking-wider transition-all hover:brightness-125 cursor-pointer"
            style={{ border: `1px solid ${c(0.22)}`, color: c(0.85) }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{
                backgroundColor: assessment.vigilanceColor,
                boxShadow: `0 0 8px ${assessment.vigilanceColor}`,
              }}
            />
            <span>{assessment.vigilanceCode} · {assessment.networkCode}</span>
          </motion.button>
        ) : (
          <motion.div
            key="ribbon"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="pointer-events-auto wm-glass-subtle rounded-xl px-4 py-2 max-w-2xl w-full relative overflow-hidden"
            style={{ border: `1px solid ${c(0.2)}` }}
          >
            {/* Subtle top pulse line synchronized to thalamocortical pacing */}
            <div
              className="absolute top-0 left-0 right-0 h-[1.5px] transition-opacity duration-300"
              style={{
                background: `linear-gradient(90deg, transparent, ${assessment.networkColor}, ${assessment.vigilanceColor}, transparent)`,
                opacity: 0.25 + thoughtLoopPulse * 0.75,
              }}
            />

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="relative flex items-center justify-center w-2.5 h-2.5 shrink-0">
                  {thoughtLoopPulse > 0.2 && (
                    <span
                      className="absolute inset-0 rounded-full wm-pulse-ring"
                      style={{ backgroundColor: assessment.vigilanceColor }}
                    />
                  )}
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      backgroundColor: assessment.vigilanceColor,
                      boxShadow: `0 0 8px ${assessment.vigilanceColor}`,
                    }}
                  />
                </span>
                <span
                  className="text-[9px] font-mono font-semibold uppercase tracking-[0.14em]"
                  style={{ color: assessment.vigilanceColor }}
                >
                  {assessment.vigilanceLabel}
                </span>
                <span className="text-[9px] font-mono text-white/25">·</span>
                <span
                  className="text-[9px] font-mono font-semibold uppercase tracking-[0.12em]"
                  style={{ color: assessment.networkColor }}
                >
                  {assessment.networkCode}
                </span>
                {circadianState && (
                  <span className="text-[9px] font-mono text-neutral-500 hidden sm:inline tabular-nums">
                    · CT {circadianState.circadian_time_hours.toFixed(1)}h
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setExpandedNote((e) => !e)}
                  title={expandedNote ? "Compact status line" : "Expand clinical impression"}
                  className="text-[8.5px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded text-slate-400 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-colors cursor-pointer"
                >
                  {expandedNote ? "Compact" : "Note"}
                </button>
                <button
                  onClick={() => setCollapsed(true)}
                  title="Minimize status ribbon"
                  className="text-neutral-500 hover:text-neutral-200 transition-colors p-0.5 cursor-pointer"
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="18 15 12 9 6 15" />
                  </svg>
                </button>
              </div>
            </div>

            <p className="text-[11px] font-mono leading-snug text-slate-300/90 mt-1">
              {expandedNote ? assessment.clinicalImpression : assessment.shortStatusLine}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
