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
  const systemVitals = useLiveStore((s) => s.systemVitals);
  const eventsPerSecond = useLiveStore((s) => s.eventsPerSecond);
  const dopamineLevel = useLiveStore((s) => s.dopamineLevel);
  const emotionalState = useLiveStore((s) => s.emotionalState);
  const online = useLiveStore((s) => s.mollyAwake);

  const metrics: VitalMetric[] = useMemo(() => {
    const cpu = online ? (systemVitals?.cpu_percent ?? 0) : 0;
    const mem = online ? (systemVitals?.memory_percent ?? 0) : 0;
    const rate = online ? Math.min(eventsPerSecond, 50) : 0;
    const da = online ? dopamineLevel * 100 : 0;
    const val = online ? ((emotionalState?.valence ?? 0) + 1) * 50 : 0;
    const aro = online ? (emotionalState?.arousal ?? 0.5) * 100 : 0;

    return [
      { label: "CPU", value: cpu, max: 100, display: `${cpu.toFixed(0)}%`, color: "#38bdf8" },
      { label: "MEM", value: mem, max: 100, display: `${mem.toFixed(0)}%`, color: "#818cf8" },
      { label: "EV/s", value: rate, max: 50, display: eventsPerSecond.toFixed(1), color: "#22d3ee" },
      { label: "DA", value: da, max: 100, display: `${da.toFixed(0)}%`, color: "#a78bfa" },
      { label: "VAL", value: val, max: 100, display: `${val.toFixed(0)}%`, color: "#34d399" },
      { label: "ARO", value: aro, max: 100, display: `${aro.toFixed(0)}%`, color: "#fbbf24" },
    ];
  }, [online, systemVitals, eventsPerSecond, dopamineLevel, emotionalState]);

  return (
    <BracketFrame variant="detail-5" className="p-3.5 shrink-0">
      <div className="flex items-center justify-between mb-2.5">
        <HudSectionTitle>System Vitals</HudSectionTitle>
        <span
          className="text-[9px] font-mono uppercase tracking-widest"
          style={{ color: online ? "#34d399" : "#64748b" }}
        >
          {online ? "NOMINAL" : "OFFLINE"}
        </span>
      </div>

      <div className="space-y-2">
        {metrics.map((m) => {
          const pct = Math.max(0, Math.min(100, (m.value / m.max) * 100));
          return (
            <div key={m.label} className="flex items-center gap-2">
              <span className="text-[9.5px] font-mono text-slate-400 w-8 shrink-0">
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
