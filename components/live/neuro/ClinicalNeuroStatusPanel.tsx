"use client";

import { useMemo } from "react";
import { useLiveStore } from "@/lib/live-store";
import { synthesizeClinicalAssessment } from "@/lib/clinical-synthesis";
import type { EegBand } from "@/lib/eeg-forward-model";
import { BracketFrame, HudSectionTitle } from "../BracketFrame";

const BAND_META: Array<{ id: EegBand; symbol: string; color: string }> = [
  { id: "delta", symbol: "δ", color: "#60a5fa" },
  { id: "theta", symbol: "θ", color: "#fbbf24" },
  { id: "alpha", symbol: "α", color: "#34d399" },
  { id: "beta",  symbol: "β", color: "#818cf8" },
  { id: "gamma", symbol: "γ", color: "#f472b6" },
];

function formatCt(hours: number | undefined): string {
  if (hours === undefined || !Number.isFinite(hours)) return "—";
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours % 1) * 60);
  return `CT ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export default function ClinicalNeuroStatusPanel() {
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

  const { qeeg } = assessment;

  return (
    <BracketFrame variant="detail-5" className="p-3 space-y-2.5 shrink-0">
      <div className="flex items-center justify-between gap-2">
        <HudSectionTitle>Bedside Neurological Status</HudSectionTitle>
        <span className="text-[8px] font-mono text-white/45 shrink-0">
          {formatCt(circadianState?.circadian_time_hours)}
        </span>
      </div>

      {/* Primary Vigilance Stage + Large-Scale Network badges */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[9px] font-mono font-bold tracking-wider uppercase border"
          style={{
            color: assessment.vigilanceColor,
            background: `${assessment.vigilanceColor}16`,
            borderColor: `${assessment.vigilanceColor}40`,
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{
              background: assessment.vigilanceColor,
              boxShadow: mollyAwake ? `0 0 6px ${assessment.vigilanceColor}` : "none",
            }}
          />
          {assessment.vigilanceCode}
        </span>

        <span
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-mono font-semibold tracking-wider uppercase border"
          style={{
            color: assessment.networkColor,
            background: `${assessment.networkColor}14`,
            borderColor: `${assessment.networkColor}35`,
          }}
        >
          {assessment.networkCode}
        </span>

        <span
          className="ml-auto inline-flex items-center px-1.5 py-0.5 rounded text-[8px] font-mono uppercase border"
          style={{
            color: assessment.stressColor,
            background: `${assessment.stressColor}12`,
            borderColor: `${assessment.stressColor}30`,
          }}
        >
          HPA: {assessment.stressLabel}
        </span>
      </div>

      {/* 5-Band qEEG Relative Spectral Power Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[7.5px] font-mono uppercase tracking-wider text-white/45">
          <span>qEEG Relative Band Power</span>
          <span className="text-white/65">DOM: {qeeg.dominantBand.toUpperCase()}</span>
        </div>
        <div className="h-2.5 w-full rounded overflow-hidden flex bg-white/[0.05] border border-white/[0.08]">
          {BAND_META.map((b) => {
            const pct = Math.max(0, qeeg.bandPower[b.id] * 100);
            return (
              <div
                key={b.id}
                style={{
                  width: `${pct}%`,
                  background: b.color,
                  opacity: mollyAwake ? 0.85 : 0.25,
                }}
                className="h-full transition-all duration-700"
                title={`${b.symbol}: ${pct.toFixed(1)}%`}
              />
            );
          })}
        </div>
        <div className="grid grid-cols-5 gap-1 text-[8px] font-mono">
          {BAND_META.map((b) => (
            <div key={b.id} className="flex items-center justify-between px-1 py-0.5 rounded bg-white/[0.025]">
              <span style={{ color: b.color }} className="font-semibold">
                {b.symbol}
              </span>
              <span className="text-white/75 tabular-nums">
                {mollyAwake ? `${(qeeg.bandPower[b.id] * 100).toFixed(0)}%` : "—"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Quantitative Electrophysiology Biomarker Grid */}
      <div className="grid grid-cols-5 gap-1 pt-1 border-t border-white/[0.06] font-mono">
        <div className="rounded bg-white/[0.025] px-1.5 py-1 text-center">
          <div className="text-[6.5px] text-white/40 uppercase">PDR</div>
          <div className="text-[9.5px] font-semibold text-emerald-300 tabular-nums">
            {mollyAwake ? `${qeeg.pdrHz.toFixed(1)}` : "—"}
          </div>
          <div className="text-[6px] text-white/30">Hz</div>
        </div>
        <div className="rounded bg-white/[0.025] px-1.5 py-1 text-center">
          <div className="text-[6.5px] text-white/40 uppercase">ADR</div>
          <div className="text-[9.5px] font-semibold text-sky-300 tabular-nums">
            {mollyAwake ? qeeg.adr.toFixed(1) : "—"}
          </div>
          <div className="text-[6px] text-white/30">α/δ</div>
        </div>
        <div className="rounded bg-white/[0.025] px-1.5 py-1 text-center">
          <div className="text-[6.5px] text-white/40 uppercase">SEF95</div>
          <div className="text-[9.5px] font-semibold text-violet-300 tabular-nums">
            {mollyAwake ? `${qeeg.sef95Hz.toFixed(0)}` : "—"}
          </div>
          <div className="text-[6px] text-white/30">Hz</div>
        </div>
        <div className="rounded bg-white/[0.025] px-1.5 py-1 text-center">
          <div className="text-[6.5px] text-white/40 uppercase">γ-Coh</div>
          <div className="text-[9.5px] font-semibold text-pink-300 tabular-nums">
            {mollyAwake ? `${(qeeg.globalCoherence * 100).toFixed(0)}%` : "—"}
          </div>
          <div className="text-[6px] text-white/30">Sync</div>
        </div>
        <div className="rounded bg-white/[0.025] px-1.5 py-1 text-center">
          <div className="text-[6.5px] text-white/40 uppercase">E/I</div>
          <div className="text-[9.5px] font-semibold text-amber-300 tabular-nums">
            {mollyAwake ? qeeg.meanEiRatio.toFixed(2) : "—"}
          </div>
          <div className="text-[6px] text-white/30">Ratio</div>
        </div>
      </div>

      {/* Autonomic & Neuromodulatory Profile */}
      <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/[0.06] text-[8.5px]">
        <div className="rounded bg-white/[0.02] px-2 py-1 border border-white/[0.05]">
          <div className="text-[6.5px] font-mono uppercase tracking-wider text-white/40">Autonomic</div>
          <div className="font-mono text-[8.5px] truncate mt-0.5" style={{ color: assessment.autonomicColor }}>
            {assessment.autonomicLabel}
          </div>
        </div>
        <div className="rounded bg-white/[0.02] px-2 py-1 border border-white/[0.05]">
          <div className="text-[6.5px] font-mono uppercase tracking-wider text-white/40">LC / NE Mode</div>
          <div className="font-mono text-[8.5px] text-sky-300/90 truncate mt-0.5">
            {assessment.lcModeLabel}
          </div>
        </div>
        <div className="rounded bg-white/[0.02] px-2 py-1 border border-white/[0.05]">
          <div className="text-[6.5px] font-mono uppercase tracking-wider text-white/40">Mesolimbic DA</div>
          <div className="font-mono text-[8.5px] text-violet-300/90 truncate mt-0.5">
            {assessment.daStateLabel}
          </div>
        </div>
        <div className="rounded bg-white/[0.02] px-2 py-1 border border-white/[0.05]">
          <div className="text-[6.5px] font-mono uppercase tracking-wider text-white/40">Affective Tone</div>
          <div className="font-mono text-[8.5px] text-emerald-300/90 truncate mt-0.5">
            {assessment.affectDominant}
          </div>
        </div>
      </div>

      {/* Live Phase-Locked Functional Connectivity (from Wilson-Cowan worker) */}
      {mollyAwake && qeeg.activeConnections.length > 0 && (
        <div className="pt-1 border-t border-white/[0.06] space-y-1">
          <div className="text-[6.5px] font-mono uppercase tracking-wider text-white/40">
            Phase-Locked Functional Links
          </div>
          <div className="flex flex-wrap gap-1">
            {qeeg.activeConnections.slice(0, 4).map((conn) => (
              <span
                key={`${conn.source}-${conn.target}`}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-400/20 text-[8px] font-mono text-cyan-200"
              >
                <span className="uppercase">{conn.source.replace(/_/g, " ")}</span>
                <span className="text-cyan-400/60">↔</span>
                <span className="uppercase">{conn.target.replace(/_/g, " ")}</span>
                <span className="text-cyan-300/80 tabular-nums">{Math.round(conn.coherence * 100)}%</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Live Bedside Clinical Impression Note */}
      <div className="rounded bg-white/[0.025] border border-white/[0.07] p-2">
        <div className="text-[7px] font-mono uppercase tracking-widest text-white/40 mb-1">
          Clinical Impression
        </div>
        <p className="text-[10px] leading-relaxed text-slate-300/90">
          {assessment.clinicalImpression}
        </p>
      </div>
    </BracketFrame>
  );
}
