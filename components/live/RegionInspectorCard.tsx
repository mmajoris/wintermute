"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useLiveStore } from "@/lib/live-store";
import { useViewportStore } from "@/lib/viewport-store";
import { useHudColor } from "@/components/ui/hud-theme";
import { BRAIN_MODEL_REGISTRY } from "@/lib/brain-model-loader";
import { getCollectionsForRegion, REGION_CENTERS } from "@/lib/collection-mapping";
import { TRUE_MESH_CENTERS, getExplosionOffset } from "@/lib/brain-explosion";
import { getDigitalEmbodiment } from "@/lib/digital-embodiment";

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
  const collections = region ? getCollectionsForRegion(region.id) : [];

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
              {region.category}
              {collections.length > 0 && ` · ${collections.length} col`}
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
            CLICK TO INSPECT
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
  const collections = getCollectionsForRegion(selectedRegionId);
  const embodiment = getDigitalEmbodiment(selectedRegionId);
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

  return (
    <motion.div
      key={region.id}
      initial={{ opacity: 0, y: 12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className="pointer-events-auto wm-glass rounded-xl overflow-hidden w-80 max-w-[calc(100vw-2rem)]"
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
        {/* Title row */}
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
            <div className="flex items-center gap-1.5 mt-0.5 pl-4.5">
              <span
                className="text-[9px] font-mono uppercase tracking-[0.12em]"
                style={{ color: `${region.color}` }}
              >
                {embodiment ? embodiment.layer : region.category}
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              selectRegion(null);
              isolateRegion(null);
            }}
            className="text-neutral-500 hover:text-white transition-colors p-1 rounded hover:bg-white/5"
            title="Deselect region (Esc)"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Live firing meter */}
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-mono uppercase tracking-wider text-neutral-500 w-14 shrink-0">
            ACTIVITY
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

        {/* Molly Digital Embodiment semantics */}
        {embodiment && (
          <div
            className="rounded-lg p-2.5 space-y-1"
            style={{
              background: "rgba(255, 255, 255, 0.025)",
              border: "1px solid rgba(255, 255, 255, 0.06)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-medium text-slate-200">
                {embodiment.role}
              </span>
              <span
                className="text-[8px] font-mono px-1.5 py-0.5 rounded shrink-0"
                style={{
                  color: c(0.85),
                  background: c(0.1),
                }}
              >
                {embodiment.llmTier.split(" ")[0]}
              </span>
            </div>
            <p className="text-[10.5px] leading-relaxed text-slate-400">
              {embodiment.digitalMeaning}
            </p>
          </div>
        )}

        {/* Qdrant Collections */}
        {collections.length > 0 && (
          <div>
            <div className="text-[8.5px] font-mono uppercase tracking-[0.14em] text-neutral-500 mb-1">
              Qdrant Collections ({collections.length})
            </div>
            <div className="flex flex-wrap gap-1">
              {collections.slice(0, 6).map((col) => (
                <span
                  key={col}
                  className="text-[9.5px] font-mono px-1.5 py-0.5 rounded"
                  style={{
                    color: c(0.9),
                    background: c(0.08),
                    border: `1px solid ${c(0.2)}`,
                  }}
                >
                  {col}
                </span>
              ))}
              {collections.length > 6 && (
                <span className="text-[9px] font-mono text-neutral-500 self-center px-1">
                  +{collections.length - 6} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* Quick Spatial Actions */}
        <div className="flex items-center gap-1.5 pt-1 border-t border-white/[0.06]">
          {center && (
            <button
              onClick={() => focusCameraOnPoint(center, 15)}
              className="flex-1 px-2 py-1.5 rounded-md text-[10px] font-mono uppercase tracking-wider transition-all hover:brightness-125"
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
            className="flex-1 px-2 py-1.5 rounded-md text-[10px] font-mono uppercase tracking-wider transition-all"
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
            className="px-2.5 py-1.5 rounded-md text-[10px] font-mono uppercase tracking-wider transition-all"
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
            className="px-2.5 py-1.5 rounded-md text-[10px] font-mono uppercase tracking-wider text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] transition-all"
            title="Open full anatomical & schema dossier in Atlas"
          >
            Atlas
          </button>
        </div>
      </div>
    </motion.div>
  );
}
