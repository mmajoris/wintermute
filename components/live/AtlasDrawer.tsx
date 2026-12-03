"use client";

import { useMemo } from "react";
import { useLiveStore } from "@/lib/live-store";
import { findNodeById } from "@/data/mappings";
import { CATEGORY_COLORS } from "@/lib/constants";
import { BRAIN_MODEL_REGISTRY } from "@/lib/brain-model-loader";
import { getClinicalAnatomy } from "@/lib/clinical-neuroanatomy";
import { useHudColor } from "@/components/ui/hud-theme";
import { BracketFrame, HudSectionTitle, HudDivider } from "./BracketFrame";

const MODEL_TO_ANATOMY: Record<string, string> = {
  "left-hemisphere": "cerebrum",
  "right-hemisphere": "cerebrum",
  "medulla": "medulla-oblongata",
  "auditory-cortex": "primary-auditory-cortex",
  "olfactory-bulb": "cn-i-olfactory",
  "globus-pallidus": "globus-pallidus-external",
  "cn-i": "cn-i-olfactory",
  "cn-ii": "cn-ii-optic",
  "cn-iii": "cn-iii-oculomotor",
  "cn-iv": "cn-iv-trochlear",
  "cn-v": "cn-v-trigeminal",
  "cn-vi": "cn-vi-abducens",
  "cn-vii": "cn-vii-facial",
  "cn-viii": "cn-viii-vestibulocochlear",
  "cn-ix": "cn-ix-glossopharyngeal",
  "cn-x": "cn-x-vagus",
  "cn-xi": "cn-xi-accessory",
  "cn-xii": "cn-xii-hypoglossal",
};

export default function AtlasDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const c = useHudColor();
  const selectedRegionId = useLiveStore((s) => s.selectedRegionId);
  const oscillationState = useLiveStore((s) => s.oscillationState);
  const regionActivity = useLiveStore((s) => s.regionActivity);

  const anatomyId = selectedRegionId
    ? MODEL_TO_ANATOMY[selectedRegionId] ?? selectedRegionId
    : null;

  const node = useMemo(
    () => (anatomyId ? findNodeById(anatomyId) : undefined),
    [anatomyId],
  );

  const modelRegion = selectedRegionId
    ? BRAIN_MODEL_REGISTRY.find((r) => r.id === selectedRegionId)
    : undefined;
  const dossier = selectedRegionId ? getClinicalAnatomy(selectedRegionId) : null;
  const intensity = selectedRegionId ? (regionActivity.get(selectedRegionId)?.intensity ?? 0) : 0;

  const linkedOscillators = (dossier?.oscillatorPopIds ?? [])
    .map((popId) => oscillationState?.populations.find((p) => p.id === popId))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const color = modelRegion?.color ?? (node ? CATEGORY_COLORS[node.category] : "#38bdf8") ?? "#38bdf8";

  if (!open) return null;

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <BracketFrame variant="combo-e" className="px-4 py-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: c(0.8), boxShadow: `0 0 6px ${c(0.5)}` }} />
            <span className="text-[10px] uppercase tracking-[0.15em] font-medium" style={{ color: c(0.75) }}>
              Clinical Neuroanatomy Atlas
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-500 hover:text-neutral-300 transition-colors p-1 cursor-pointer"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </BracketFrame>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto hud-scrollbar p-3 space-y-3">
        {!node && !dossier ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="text-[10px] uppercase tracking-widest mb-2" style={{ color: c(0.45) }}>
              No Structure Selected
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Select any cortical or subcortical structure in the 3D viewport to inspect Brodmann cytoarchitecture, vascular supply, receptor pharmacology, and live local field oscillations.
            </p>
          </div>
        ) : (
          <>
            {/* Anatomical Overview Card */}
            <BracketFrame variant="combo-a" className="overflow-hidden">
              <div className="h-px w-full" style={{ background: `linear-gradient(90deg, ${color}, ${color}00)` }} />
              <div className="p-4">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}60` }} />
                    <span className="text-sm font-semibold text-white truncate">
                      {modelRegion?.name ?? node?.name}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono tabular-nums" style={{ color }}>
                    {Math.round(intensity * 100)}%
                  </span>
                </div>

                {dossier && (
                  <div className="text-[9.5px] font-mono text-slate-400">
                    {dossier.brodmann}
                  </div>
                )}

                <p className="text-[11px] text-neutral-300 leading-relaxed mt-2">
                  {dossier?.clinicalRole ?? node?.description}
                </p>

                {node && node.functions.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {node.functions.slice(0, 6).map((fn, i) => (
                      <span
                        key={i}
                        className="text-[9px] px-1.5 py-0.5 border rounded"
                        style={{ borderColor: `${color}30`, color, background: `${color}08` }}
                      >
                        {fn}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </BracketFrame>

            {/* Functional Neuroanatomy & Vascular Dossier */}
            {dossier && (
              <BracketFrame variant="notched" className="p-4 space-y-2.5">
                <HudSectionTitle>Clinical Neuroanatomy</HudSectionTitle>
                <div className="space-y-2 text-[10.5px]">
                  <div>
                    <div className="text-[8.5px] font-mono uppercase tracking-wider text-slate-500">
                      Functional Network
                    </div>
                    <div className="text-slate-200 mt-0.5">{dossier.network}</div>
                  </div>
                  <div>
                    <div className="text-[8.5px] font-mono uppercase tracking-wider text-slate-500">
                      Arterial Vascular Supply
                    </div>
                    <div className="text-slate-300 font-mono text-[10px] mt-0.5">{dossier.vascular}</div>
                  </div>
                  <div>
                    <div className="text-[8.5px] font-mono uppercase tracking-wider text-slate-500">
                      Activation Correlate
                    </div>
                    <div className="text-slate-300 leading-relaxed mt-0.5">{dossier.activationCorrelate}</div>
                  </div>
                </div>

                <HudDivider />

                <div>
                  <div className="text-[8.5px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                    Primary Neurotransmitters &amp; Receptors
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {dossier.neurotransmitters.map((nt) => (
                      <span
                        key={nt}
                        className="text-[9px] font-mono px-1.5 py-0.5 rounded"
                        style={{
                          color: c(0.9),
                          background: c(0.08),
                          border: `1px solid ${c(0.22)}`,
                        }}
                      >
                        {nt}
                      </span>
                    ))}
                  </div>
                </div>
              </BracketFrame>
            )}

            {/* Live Regional Local-Field Oscillators */}
            {linkedOscillators.length > 0 && (
              <BracketFrame variant="detail-3" className="p-4">
                <HudSectionTitle>Live Regional Electrophysiology</HudSectionTitle>
                <div className="mt-2.5 space-y-1.5">
                  {linkedOscillators.map((pop) => {
                    const ei = pop.inhibitory > 0.01 ? pop.excitatory / pop.inhibitory : 1;
                    return (
                      <div
                        key={pop.id}
                        className="p-2 rounded bg-white/[0.025] border border-white/[0.06] font-mono text-[9.5px] space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-white uppercase font-semibold">
                            {pop.id.replace(/_/g, " ")}
                          </span>
                          <span className={pop.bound ? "text-emerald-400 text-[8.5px]" : "text-slate-500 text-[8.5px]"}>
                            {pop.bound ? "PHASE-BOUND" : "UNBOUND"}
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1 text-[8.5px] text-slate-400">
                          <div>f: <span className="text-emerald-300">{pop.estimated_frequency_hz.toFixed(1)}Hz</span></div>
                          <div>Amp: <span className="text-sky-300">{(pop.amplitude * 100).toFixed(0)}%</span></div>
                          <div>Coh: <span className="text-violet-300">{(pop.coherence * 100).toFixed(0)}%</span></div>
                          <div>E/I: <span className="text-amber-300">{ei.toFixed(2)}</span></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </BracketFrame>
            )}

            {/* Structural White-Matter Connectivity */}
            {node && node.connections.length > 0 && (
              <BracketFrame variant="crosshair" className="p-4">
                <HudSectionTitle>White-Matter Tracts ({node.connections.length})</HudSectionTitle>
                <div className="mt-2 space-y-1">
                  {node.connections.slice(0, 10).map((conn, i) => (
                    <div key={i} className="flex items-center gap-2 text-[10px]">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          conn.type === "excitatory"
                            ? "bg-emerald-500"
                            : conn.type === "inhibitory"
                              ? "bg-red-500"
                              : "bg-blue-500"
                        }`}
                      />
                      <span style={{ color: c(0.45) }}>{conn.type}</span>
                      <span className="text-slate-300 capitalize">
                        → {conn.targetId.replace(/-/g, " ")}
                      </span>
                      <span className="ml-auto font-mono text-[9px] text-slate-500">
                        {(conn.strength * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                  {node.connections.length > 10 && (
                    <div className="text-[9px]" style={{ color: c(0.35) }}>
                      +{node.connections.length - 10} additional tracts
                    </div>
                  )}
                </div>
              </BracketFrame>
            )}
          </>
        )}
      </div>
    </div>
  );
}
