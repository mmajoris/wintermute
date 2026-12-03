"use client";

import { useMemo } from "react";
import { useLiveStore } from "@/lib/live-store";
import { useHudColor } from "@/components/ui/hud-theme";
import { BracketFrame, HudSectionTitle } from "./BracketFrame";

interface VitalMetric {
  label: string;
  value: number;
  max: number;
  display: string;
  color: string;
}

export default function LiveStatsPanel() {
  const c = useHudColor();
  const emotionalState = useLiveStore((s) => s.emotionalState);
  const autonomicBalance = useLiveStore((s) => s.autonomicBalance);
  const oscillationState = useLiveStore((s) => s.oscillationState);
  const pfcRegulation = useLiveStore((s) => s.pfcRegulation);
  const corticalModulation = useLiveStore((s) => s.corticalModulation);
  const hpaAxisState = useLiveStore((s) => s.hpaAxisState);
  const neurochemistryState = useLiveStore((s) => s.neurochemistryState);
  const dopamineLevel = useLiveStore((s) => s.dopamineLevel);
  const online = useLiveStore((s) => s.mollyAwake);

  const metrics: VitalMetric[] = useMemo(() => {
    const arousal = online ? (emotionalState?.arousal ?? 0.48) * 100 : 0;
    const vagal = online
      ? (autonomicBalance?.vagal_tone ?? autonomicBalance?.parasympathetic_tone ?? 0.65) * 100
      : 0;
    const gammaCoh = online ? (oscillationState?.global_coherence ?? 0.62) * 100 : 0;
    const pfcCap = online
      ? (pfcRegulation?.regulation_capacity ?? corticalModulation?.prefrontal_contribution ?? 0.78) * 100
      : 0;
    const cortisol = online
      ? (hpaAxisState?.cortisol ?? neurochemistryState?.cortisol ?? 0.2) * 100
      : 0;
    const da = online ? dopamineLevel * 100 : 0;

    return [
      { label: "AROUSAL",  value: arousal,  max: 100, display: `${arousal.toFixed(0)}%`,  color: "#fbbf24" },
      { label: "VAGAL",    value: vagal,    max: 100, display: `${vagal.toFixed(0)}%`,    color: "#34d399" },
      { label: "γ-COH",    value: gammaCoh, max: 100, display: `${gammaCoh.toFixed(0)}%`, color: "#f472b6" },
      { label: "PFC CAP",  value: pfcCap,   max: 100, display: `${pfcCap.toFixed(0)}%`,   color: "#38bdf8" },
      { label: "CORTISOL", value: cortisol, max: 100, display: `${cortisol.toFixed(0)}%`, color: cortisol > 65 ? "#ef4444" : "#f97316" },
      { label: "DA TONE",  value: da,       max: 100, display: `${da.toFixed(0)}%`,       color: "#a78bfa" },
    ];
  }, [
    online,
    emotionalState,
    autonomicBalance,
    oscillationState,
    pfcRegulation,
    corticalModulation,
    hpaAxisState,
    neurochemistryState,
    dopamineLevel,
  ]);

  const statusLabel = !online
    ? "STANDBY"
    : (hpaAxisState?.cortisol ?? neurochemistryState?.cortisol ?? 0) > 0.7
      ? "ELEVATED HPA"
      : "STABLE";
  const statusColor = !online
    ? "#64748b"
    : statusLabel === "ELEVATED HPA"
      ? "#f97316"
      : "#34d399";

  return (
    <BracketFrame variant="detail-5" className="p-3.5 shrink-0">
      <div className="flex items-center justify-between mb-2.5">
        <HudSectionTitle>Neurophysiological Vitals</HudSectionTitle>
        <span
          className="text-[9px] font-mono uppercase tracking-widest"
          style={{ color: statusColor }}
        >
          {statusLabel}
        </span>
      </div>

      <div className="space-y-2">
        {metrics.map((m) => {
          const pct = Math.max(0, Math.min(100, (m.value / m.max) * 100));
          return (
            <div key={m.label} className="flex items-center gap-2">
              <span className="text-[8.5px] font-mono text-slate-400 w-14 shrink-0">
                {m.label}
              </span>
              <div
                className="flex-1 h-1.5 rounded-full overflow-hidden"
                style={{ background: c(0.08) }}
              >
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${pct}%`,
                    background: `linear-gradient(90deg, ${m.color}55, ${m.color})`,
                    boxShadow: online && pct > 5 ? `0 0 8px ${m.color}55` : "none",
                  }}
                />
              </div>
              <span
                className="text-[10px] font-mono tabular-nums w-9 text-right shrink-0"
                style={{ color: online ? m.color : "#475569" }}
              >
                {online ? m.display : "—"}
              </span>
            </div>
          );
        })}
      </div>
    </BracketFrame>
  );
}
