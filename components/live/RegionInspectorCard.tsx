"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useLiveStore } from "@/lib/live-store";
import { useViewportStore } from "@/lib/viewport-store";
import { useHudColor } from "@/components/ui/hud-theme";
import { BRAIN_MODEL_REGISTRY } from "@/lib/brain-model-loader";
import { REGION_CENTERS } from "@/lib/collection-mapping";
import { TRUE_MESH_CENTERS, getExplosionOffset } from "@/lib/brain-explosion";
import { getClinicalAnatomy } from "@/lib/clinical-neuroanatomy";

export function HoverReadoutPill() {
  const hoveredRegionId = useLiveStore((s) => s.hoveredRegionId);
  const selectedRegionId = useLiveStore((s) => s.selectedRegionId);
  const regionActivity = useLiveStore((s) => s.regionActivity);
  const c = useHudColor();

  const region =
    hoveredRegionId && hoveredRegionId !== selectedRegionId
      ? BRAIN_MODEL_REGISTRY.find((r) => r.id === hoveredRegionId)
      : null;

  const intensity = region ? (regionActivity.get(region.id)?.intensity ?? 0) : 0;
  const dossier = region ? getClinicalAnatomy(region.id) : null;

  return (
    <AnimatePresence>
      {region && (
        <motion.div
          key={region.id}
          initial={{ opacity: 0, y: 6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 4, scale: 0.97 }}
          transition={{ duration: 0.14 }}
          className="pointer-events-none wm-glass-subtle rounded-lg px-3 py-1.5 flex items-center gap-2.5"
          style={{ border: `1px solid ${region.color}45` }}
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{
              backgroundColor: region.color,
              boxShadow: `0 0 8px ${region.color}`,
            }}
          />
          <div className="flex flex-col">
            <span className="text-[11px] font-medium text-white leading-tight">
              {region.name}
            </span>
            <span className="text-[9px] font-mono uppercase tracking-wider text-neutral-400">
              {dossier ? dossier.network.split("·")[0].trim() : region.category}
            </span>
          </div>
          {intensity > 0.04 && (
            <span
              className="text-[10px] font-mono font-semibold tabular-nums ml-1 px-1.5 py-0.5 rounded"
              style={{
                color: region.color,
                background: `${region.color}18`,
              }}
            >
              {Math.round(intensity * 100)}%
            </span>
          )}
          <span
            className="text-[8px] font-mono uppercase tracking-widest ml-0.5"
            style={{ color: c(0.55) }}
          >
            INSPECT
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function RegionInspectorCard({
  onOpenAtlas,
}: {
  onOpenAtlas: () => void;
}) {
  const c = useHudColor();
  const selectedRegionId = useLiveStore((s) => s.selectedRegionId);
  const selectRegion = useLiveStore((s) => s.selectRegion);
  const regionActivity = useLiveStore((s) => s.regionActivity);
  const oscillationState = useLiveStore((s) => s.oscillationState);
  const hiddenRegionIds = useLiveStore((s) => s.hiddenRegionIds);
  const isolatedRegionId = useLiveStore((s) => s.isolatedRegionId);
  const hideRegion = useLiveStore((s) => s.hideRegion);
  const unhideRegion = useLiveStore((s) => s.unhideRegion);
  const isolateRegion = useLiveStore((s) => s.isolateRegion);
  const focusCameraOnPoint = useViewportStore((s) => s.focusCameraOnPoint);
  const explodedAmount = useViewportStore((s) => s.explodedAmount);

  const region = selectedRegionId
    ? BRAIN_MODEL_REGISTRY.find((r) => r.id === selectedRegionId)
    : null;

  if (!region || !selectedRegionId) return null;

  const intensity = regionActivity.get(selectedRegionId)?.intensity ?? 0;
  const dossier = getClinicalAnatomy(selectedRegionId);
  const isHidden = hiddenRegionIds.has(selectedRegionId);
  const isIsolated = isolatedRegionId === selectedRegionId;
  const baseCenter = TRUE_MESH_CENTERS[selectedRegionId] ?? REGION_CENTERS[selectedRegionId];
  const ex = getExplosionOffset(selectedRegionId);
  const center: [number, number, number] | undefined = baseCenter
    ? [
        baseCenter[0] + ex[0] * explodedAmount,
        baseCenter[1] + ex[1] * explodedAmount,
        baseCenter[2] + ex[2] * explodedAmount,
      ]
    : undefined;

  // Match live Wilson-Cowan oscillator populations associated with this structure
  const linkedOscillators = (dossier?.oscillatorPopIds ?? [])
    .map((popId) => oscillationState?.populations.find((p) => p.id === popId))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <motion.div
      key={region.id}
      initial={{ opacity: 0, y: 12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className="pointer-events-auto wm-glass rounded-xl overflow-hidden w-84 max-w-[calc(100vw-2rem)]"
      style={{
        border: `1px solid ${region.color}45`,
        boxShadow: `0 16px 48px rgba(0,0,0,0.65), 0 0 28px ${region.color}18`,
      }}
    >
      {/* Accent bar */}
      <div
        className="h-[2px] w-full"
        style={{
          background: `linear-gradient(90deg, ${region.color}, ${c(0.75)}, transparent)`,
        }}
      />

      <div className="p-3.5 space-y-2.5">
        {/* Title & Brodmann row */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{
                  backgroundColor: region.color,
                  boxShadow: `0 0 10px ${region.color}`,
                }}
              />
              <h3 className="text-[13px] font-semibold text-white truncate">
                {region.name}
              </h3>
            </div>
            <div className="mt-0.5 pl-4.5 text-[9px] font-mono text-slate-400 truncate">
              {dossier ? dossier.brodmann : region.category}
            </div>
          </div>

          <button
            onClick={() => {
              selectRegion(null);
              isolateRegion(null);
            }}
            className="text-neutral-500 hover:text-white transition-colors p-1 rounded hover:bg-white/5 cursor-pointer"
            title="Deselect structure (Esc)"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Regional BOLD / Activation meter */}
        <div className="flex items-center gap-2">
          <span className="text-[8.5px] font-mono uppercase tracking-wider text-neutral-500 w-16 shrink-0">
            BOLD / ACT
          </span>
          <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-200"
              style={{
                width: `${Math.max(intensity * 100, 3)}%`,
                background: `linear-gradient(90deg, ${region.color}88, ${region.color})`,
                boxShadow: intensity > 0.15 ? `0 0 8px ${region.color}` : "none",
              }}
            />
          </div>
          <span
            className="text-[10px] font-mono tabular-nums w-9 text-right"
            style={{ color: intensity > 0.05 ? region.color : "#64748b" }}
          >
            {Math.round(intensity * 100)}%
          </span>
        </div>

        {/* Clinical Neuroanatomy Dossier */}
        {dossier && (
          <div
            className="rounded-lg p-2.5 space-y-1.5"
            style={{
              background: "rgba(255, 255, 255, 0.025)",
              border: "1px solid rgba(255, 255, 255, 0.06)",
            }}
          >
            <div className="text-[9px] font-mono" style={{ color: region.color }}>
              {dossier.network}
            </div>
            <p className="text-[10.5px] leading-relaxed text-slate-300">
              {dossier.clinicalRole}
            </p>
            <div className="pt-1 border-t border-white/[0.06] text-[9px] font-mono text-slate-400">
              <span className="text-slate-500">Vascular: </span>
              {dossier.vascular}
            </div>
            <div className="flex flex-wrap gap-1 pt-0.5">
              {dossier.neurotransmitters.map((nt) => (
                <span
                  key={nt}
                  className="text-[8.5px] font-mono px-1.5 py-0.5 rounded"
                  style={{
                    color: c(0.9),
                    background: c(0.08),
                    border: `1px solid ${c(0.18)}`,
                  }}
                >
                  {nt}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Live Regional Wilson-Cowan Oscillators */}
        {linkedOscillators.length > 0 && (
          <div>
            <div className="text-[8px] font-mono uppercase tracking-[0.14em] text-neutral-500 mb-1">
              Regional Oscillators ({linkedOscillators.length})
            </div>
            <div className="space-y-1 max-h-24 overflow-y-auto hud-scrollbar pr-0.5">
              {linkedOscillators.slice(0, 4).map((pop) => {
                const ei = pop.inhibitory > 0.01 ? pop.excitatory / pop.inhibitory : 1;
                return (
                  <div
                    key={pop.id}
                    className="flex items-center justify-between px-2 py-1 rounded bg-white/[0.03] border border-white/[0.05] text-[9px] font-mono"
                  >
                    <span className="text-slate-200 uppercase">{pop.id.replace(/_/g, " ")}</span>
                    <span className="text-emerald-300 tabular-nums">{pop.estimated_frequency_hz.toFixed(1)}Hz</span>
                    <span className="text-sky-300 tabular-nums">A:{(pop.amplitude * 100).toFixed(0)}%</span>
                    <span className="text-amber-300 tabular-nums">E/I {ei.toFixed(2)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Spatial Actions */}
        <div className="flex items-center gap-1.5 pt-1 border-t border-white/[0.06]">
          {center && (
            <button
              onClick={() => focusCameraOnPoint(center, 15)}
              className="flex-1 px-2 py-1.5 rounded-md text-[10px] font-mono uppercase tracking-wider transition-all hover:brightness-125 cursor-pointer"
              style={{
                color: c(0.95),
                background: c(0.12),
                border: `1px solid ${c(0.25)}`,
              }}
            >
              Focus
            </button>
          )}
          <button
            onClick={() => isolateRegion(isIsolated ? null : selectedRegionId)}
            className="flex-1 px-2 py-1.5 rounded-md text-[10px] font-mono uppercase tracking-wider transition-all cursor-pointer"
            style={
              isIsolated
                ? {
                    color: "#e0e7ff",
                    background: "rgba(99, 102, 241, 0.25)",
                    border: "1px solid rgba(129, 140, 248, 0.5)",
                  }
                : {
                    color: "#a5b4fc",
                    background: "rgba(99, 102, 241, 0.08)",
                    border: "1px solid rgba(99, 102, 241, 0.22)",
                  }
            }
          >
            {isIsolated ? "Unisolate" : "Isolate"}
          </button>
          <button
            onClick={() => (isHidden ? unhideRegion(selectedRegionId) : hideRegion(selectedRegionId))}
            className="px-2.5 py-1.5 rounded-md text-[10px] font-mono uppercase tracking-wider transition-all cursor-pointer"
            style={
              isHidden
                ? {
                    color: "#6ee7b7",
                    background: "rgba(16, 185, 129, 0.12)",
                    border: "1px solid rgba(16, 185, 129, 0.3)",
                  }
                : {
                    color: "#fca5a5",
                    background: "rgba(239, 68, 68, 0.08)",
                    border: "1px solid rgba(239, 68, 68, 0.22)",
                  }
            }
          >
            {isHidden ? "Show" : "Hide"}
          </button>
          <button
            onClick={onOpenAtlas}
            className="px-2.5 py-1.5 rounded-md text-[10px] font-mono uppercase tracking-wider text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] transition-all cursor-pointer"
            title="Open Full Neuroanatomy Dossier"
          >
            Atlas
          </button>
        </div>
      </div>
    </motion.div>
  );
}
