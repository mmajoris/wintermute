"use client";

import { useMemo, useState } from "react";
import { useLiveStore } from "@/lib/live-store";
import {
  SCALP_ELECTRODES_10_20,
  computeQuantitativeEeg,
  type TopoMetric,
} from "@/lib/eeg-forward-model";
import { BracketFrame, HudSectionTitle } from "../BracketFrame";

const GRID_SIZE = 32;

const METRIC_TABS: Array<{ id: TopoMetric; label: string; unit: string }> = [
  { id: "total",     label: "Amp",  unit: "Rel Amp" },
  { id: "delta",     label: "δ",    unit: "0.5–4 Hz" },
  { id: "theta",     label: "θ",    unit: "4–8 Hz" },
  { id: "alpha",     label: "α",    unit: "8–13 Hz" },
  { id: "beta",      label: "β",    unit: "13–30 Hz" },
  { id: "gamma",     label: "γ",    unit: "30–80 Hz" },
  { id: "coherence", label: "Coh",  unit: "Phase Sync" },
  { id: "ei",        label: "E/I",  unit: "Excit/Inhib" },
];

function getPowerAtPoint(
  px: number,
  py: number,
  powerMap: Map<string, number>,
): number {
  let sumW = 0;
  let sumV = 0;
  for (const e of SCALP_ELECTRODES_10_20) {
    const dx = px - e.x;
    const dy = py - e.y;
    const distSq = dx * dx + dy * dy;
    const w = 1 / (distSq + 0.0018);
    sumW += w;
    sumV += w * (powerMap.get(e.id) ?? 0.3);
  }
  return sumW > 0 ? sumV / sumW : 0;
}

function powerToColor(power: number): string {
  const t = Math.max(0, Math.min(1, power));
  if (t < 0.25) {
    const s = t / 0.25;
    return `rgb(${Math.round(12 + s * 18)}, ${Math.round(24 + s * 66)}, ${Math.round(92 + s * 100)})`;
  }
  if (t < 0.5) {
    const s = (t - 0.25) / 0.25;
    return `rgb(${Math.round(30 + s * 22)}, ${Math.round(90 + s * 98)}, ${Math.round(192 - s * 64)})`;
  }
  if (t < 0.75) {
    const s = (t - 0.5) / 0.25;
    return `rgb(${Math.round(52 + s * 184)}, ${Math.round(188 + s * 52)}, ${Math.round(128 - s * 88)})`;
  }
  const s = (t - 0.75) / 0.25;
  return `rgb(${Math.round(236 + s * 19)}, ${Math.round(240 - s * 145)}, ${Math.round(40 - s * 28)})`;
}

export default function BrainTopography() {
  const [metric, setMetric] = useState<TopoMetric>("alpha");
  const oscillationState = useLiveStore((s) => s.oscillationState);
  const connected = useLiveStore((s) => s.mollyAwake);

  const qeeg = useMemo(() => computeQuantitativeEeg(oscillationState), [oscillationState]);

  const { powerMap, rawLabelMap } = useMemo(() => {
    const norm = new Map<string, number>();
    const labels = new Map<string, string>();
    for (const e of SCALP_ELECTRODES_10_20) {
      const proj = qeeg.electrodes.get(e.id);
      if (!proj) {
        norm.set(e.id, 0.25);
        labels.set(e.id, "—");
        continue;
      }
      if (metric === "total") {
        norm.set(e.id, Math.min(1, proj.amplitude * 1.25));
        labels.set(e.id, `${Math.round(proj.amplitude * 75)}`);
      } else if (metric === "coherence") {
        norm.set(e.id, proj.coherence);
        labels.set(e.id, `${Math.round(proj.coherence * 100)}`);
      } else if (metric === "ei") {
        // Normalize E/I around 0.6..1.5 into 0..1
        const scaled = Math.max(0, Math.min(1, (proj.eiRatio - 0.6) / 0.9));
        norm.set(e.id, scaled);
        labels.set(e.id, proj.eiRatio.toFixed(1));
      } else {
        const bp = proj.bandPower[metric];
        // Boost visual contrast slightly since relative band power typically ranges 0.05..0.65
        norm.set(e.id, Math.min(1, bp * 1.75));
        labels.set(e.id, `${Math.round(bp * 100)}`);
      }
    }
    return { powerMap: norm, rawLabelMap: labels };
  }, [qeeg, metric]);

  const heatmapCells = useMemo(() => {
    const cells: { x: number; y: number; color: string }[] = [];
    const step = 1 / GRID_SIZE;
    const cx = 0.5, cy = 0.5, headR = 0.42;

    for (let gx = 0; gx < GRID_SIZE; gx++) {
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        const px = (gx + 0.5) * step;
        const py = (gy + 0.5) * step;
        const dx = px - cx;
        const dy = py - cy;
        if (dx * dx + dy * dy > headR * headR) continue;
        const power = getPowerAtPoint(px, py, powerMap);
        cells.push({ x: gx, y: gy, color: powerToColor(power) });
      }
    }
    return cells;
  }, [powerMap]);

  const activeTab = METRIC_TABS.find((t) => t.id === metric) ?? METRIC_TABS[0];
  const vbSize = 200;
  const cx = vbSize / 2;
  const cy = vbSize / 2;
  const headR = vbSize * 0.42;

  return (
    <BracketFrame variant="detail-3" className="p-2.5 flex flex-col" style={{ minHeight: 300 }}>
      <HudSectionTitle>
        qEEG Scalp Topography
        <span className="ml-auto text-[8px] font-normal font-mono" style={{ color: connected ? "#34d399" : "#525252" }}>
          {connected ? `${activeTab.unit}` : "STANDBY"}
        </span>
      </HudSectionTitle>

      {/* Band / Metric selector pills */}
      <div className="flex flex-wrap gap-1 mt-1.5 mb-1">
        {METRIC_TABS.map((tab) => {
          const active = tab.id === metric;
          return (
            <button
              key={tab.id}
              onClick={() => setMetric(tab.id)}
              className={`px-1.5 py-0.5 rounded text-[8px] font-mono transition-colors cursor-pointer border ${
                active
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                  : "bg-white/[0.03] text-white/50 border-white/[0.08] hover:text-white/80"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <svg viewBox={`0 0 ${vbSize} ${vbSize}`} className="w-full flex-1" style={{ maxHeight: 245 }}>
        <defs>
          <clipPath id="head-clip-qeeg">
            <circle cx={cx} cy={cy} r={headR} />
          </clipPath>
          <filter id="topo-blur-qeeg">
            <feGaussianBlur stdDeviation="3.2" />
          </filter>
          <linearGradient id="topo-legend-qeeg" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgb(12,24,92)" />
            <stop offset="25%" stopColor="rgb(30,90,192)" />
            <stop offset="50%" stopColor="rgb(52,188,128)" />
            <stop offset="75%" stopColor="rgb(236,240,40)" />
            <stop offset="100%" stopColor="rgb(255,95,12)" />
          </linearGradient>
        </defs>

        <circle cx={cx} cy={cy} r={headR + 1} fill="none" stroke="#ffffff08" strokeWidth="1" />

        <g clipPath="url(#head-clip-qeeg)" filter="url(#topo-blur-qeeg)">
          {heatmapCells.map((cell, i) => {
            const step = vbSize / GRID_SIZE;
            return (
              <rect
                key={i}
                x={cell.x * step}
                y={cell.y * step}
                width={step + 0.5}
                height={step + 0.5}
                fill={cell.color}
                opacity={0.88}
              />
            );
          })}
        </g>

        <circle cx={cx} cy={cy} r={headR} fill="none" stroke="#ffffff28" strokeWidth="1.4" />

        {/* Nasion (nose) */}
        <path
          d={`M ${cx - 6} ${cy - headR + 2} L ${cx} ${cy - headR - 8} L ${cx + 6} ${cy - headR + 2}`}
          fill="none" stroke="#ffffff30" strokeWidth="1.2"
        />

        {/* Ears (A1/A2) */}
        <ellipse cx={cx - headR - 3} cy={cy} rx="3.5" ry="8" fill="none" stroke="#ffffff20" strokeWidth="1" />
        <ellipse cx={cx + headR + 3} cy={cy} rx="3.5" ry="8" fill="none" stroke="#ffffff20" strokeWidth="1" />

        {/* International 10-20 Electrode Positions */}
        {SCALP_ELECTRODES_10_20.map((e) => {
          const ex = e.x * vbSize;
          const ey = e.y * vbSize;
          const valLabel = rawLabelMap.get(e.id) ?? "—";
          return (
            <g key={e.id}>
              <circle cx={ex} cy={ey} r="2.8" fill="rgba(5,6,8,0.55)" stroke="#ffffffcc" strokeWidth="0.6" />
              <circle cx={ex} cy={ey} r="0.9" fill="#ffffffcc" />
              <text
                x={ex}
                y={ey - 4.8}
                textAnchor="middle"
                fill="#ffffffcc"
                fontSize="5.2"
                fontFamily="'IBM Plex Mono', monospace"
                fontWeight="600"
              >
                {e.id}
              </text>
              <text
                x={ex}
                y={ey + 7.5}
                textAnchor="middle"
                fill="#ffffff80"
                fontSize="4.1"
                fontFamily="'IBM Plex Mono', monospace"
              >
                {valLabel}
              </text>
            </g>
          );
        })}

        {/* Colorbar */}
        <rect x="16" y={vbSize - 12} width="64" height="4.5" rx="1" fill="url(#topo-legend-qeeg)" />
        <text x="16" y={vbSize - 14.5} fill="#ffffff55" fontSize="3.8" fontFamily="'IBM Plex Mono', monospace">Low</text>
        <text x="80" y={vbSize - 14.5} fill="#ffffff55" fontSize="3.8" fontFamily="'IBM Plex Mono', monospace" textAnchor="end">High</text>
        <text x="48" y={vbSize - 14.5} fill="#ffffff45" fontSize="3.6" fontFamily="'IBM Plex Mono', monospace" textAnchor="middle">
          {metric === "total" ? "μV" : metric === "ei" ? "E/I" : "Rel %"}
        </text>
        <text x={vbSize - 14} y={vbSize - 9} fill="#ffffff50" fontSize="4.2" fontFamily="'IBM Plex Mono', monospace" textAnchor="end">
          DOM: {qeeg.dominantBand.toUpperCase()} · PDR {qeeg.pdrHz.toFixed(1)}Hz
        </text>
      </svg>
    </BracketFrame>
  );
}
