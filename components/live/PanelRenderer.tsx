"use client";

import { useCallback, useMemo, useRef, useEffect, useState } from "react";
import { useLiveStore, getFilteredEvents } from "@/lib/live-store";
import { useViewportStore } from "@/lib/viewport-store";
import { BRAIN_MODEL_REGISTRY } from "@/lib/brain-model-loader";
import { REGION_CENTERS } from "@/lib/collection-mapping";
import {
  formatClinicalEvent,
  type ClinicalEventCategory,
} from "@/lib/clinical-annotations";
import { useHudColor } from "@/components/ui/hud-theme";
import { BracketFrame, HudDivider, HudSectionTitle } from "./BracketFrame";
import LiveStatsPanel from "./LiveStatsPanel";
import NeuralActivityRenderer from "@/components/examples/NeuralActivityRenderer";
import { RadialPanel, TracesPanel } from "./NeurotransmitterPanels";
import NeurochemistryPanel from "./NeurochemistryPanel";
import ClinicalNeuroStatusPanel from "./neuro/ClinicalNeuroStatusPanel";
import EEGDisplay from "./neuro/EEGDisplay";
import BrainTopography from "./neuro/BrainTopography";
import HPAAxisPanel from "./neuro/HPAAxisPanel";
import AffectCircuitsPanel from "./neuro/AffectCircuitsPanel";
import DopaminePanel from "./neuro/DopaminePanel";
import CircadianPanel from "./neuro/CircadianPanel";
import CognitivePanel from "./neuro/CognitivePanel";
import MRIViewer from "./neuro/MRIViewer";
import CTScanViewer from "./neuro/CTScanViewer";
import PETScanViewer from "./neuro/PETScanViewer";
import FMRIViewer from "./neuro/fMRIViewer";
import StudyBrowserPanel from "./neuro/StudyBrowser";
import GlobalWorkspacePanel from "./neuro/GlobalWorkspacePanel";
import ExecutiveControlPanel from "./neuro/ExecutiveControlPanel";
import DecisionStrategyPanel from "./neuro/DecisionStrategyPanel";
import SocialBrainPanel from "./neuro/SocialBrainPanel";
import CerebellarSystemPanel from "./neuro/CerebellarPanel";
import AdapterEvolutionPanel from "./neuro/AdapterEvolutionPanel";

// ── Individual panel components ────────────────────────────────────────────

function CognitiveStatePanel() {
  const { activeProcesses, lastThalamicGate, lastCascade } = useLiveStore();
  return (
    <BracketFrame variant="detail-3" className="p-4 overflow-hidden shrink-0 flex flex-col">
      <HudSectionTitle>Active Cortical Circuits</HudSectionTitle>
      <div className="mt-2 space-y-1.5">
        {activeProcesses.length === 0 && !lastThalamicGate && !lastCascade && (
          <div className="text-[11px] text-neutral-600">Resting baseline activity</div>
        )}
        {activeProcesses.map((proc) => (
          <div key={proc.name} className="flex items-center gap-2 text-[11px]">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
            <span className="text-blue-300 truncate">{proc.name}</span>
          </div>
        ))}
        {lastThalamicGate && (
          <div className="flex items-center gap-2 text-[11px]">
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: lastThalamicGate.gate_open ? "#22c55e" : "#525252" }} />
            <span className="text-neutral-400">Thalamic relay gate</span>
            <span className={lastThalamicGate.gate_open ? "text-emerald-400 ml-auto font-mono text-[10px]" : "text-neutral-500 ml-auto font-mono text-[10px]"}>
              {lastThalamicGate.gate_open ? "OPEN" : "GATED"}
            </span>
          </div>
        )}
        {lastCascade && (
          <div className="flex items-center gap-2 text-[11px]">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
            <span className="text-neutral-400">Hippocampal ripple cascade</span>
            <span className="text-teal-400 ml-auto font-mono text-[10px]">{lastCascade.total_activated} traces</span>
          </div>
        )}
      </div>
    </BracketFrame>
  );
}

const MONITORED_REGIONS = [
  "thalamus", "hippocampus", "amygdala", "hypothalamus",
  "caudate-nucleus", "putamen", "nucleus-accumbens", "substantia-nigra",
  "midbrain", "pons", "medulla",
  "cerebellum", "left-hemisphere", "right-hemisphere",
];

function RegionVisibilityIcon({ status }: { status: "visible" | "hidden" | "isolated" }) {
  if (status === "hidden") {
    return (
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor"
        strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-red-400/70">
        <path d="M2 2l12 12" />
        <path d="M6.5 6.5a2 2 0 002.8 2.8" />
        <path d="M3.5 3.5C2.2 4.7 1.2 6.2 1 8c.7 4 4 6 7 6 1.2 0 2.3-.3 3.3-.9" />
        <path d="M10 4.2C10.7 3.7 11.3 3.3 12 3c1.6.8 2.8 2.2 3 5-.3 1.5-1 2.8-2 3.8" />
      </svg>
    );
  }
  if (status === "isolated") {
    return (
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor"
        strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-indigo-400/80">
        <circle cx="8" cy="8" r="3" />
        <line x1="8" y1="1" x2="8" y2="4" />
        <line x1="8" y1="12" x2="8" y2="15" />
        <line x1="1" y1="8" x2="4" y2="8" />
        <line x1="12" y1="8" x2="15" y2="8" />
      </svg>
    );
  }
  return null;
}

function RegionsPanel() {
  const {
    regionActivity, selectRegion, selectedRegionId,
    hiddenRegionIds, isolatedRegionId,
  } = useLiveStore();
  const focusCameraOnPoint = useViewportStore((s) => s.focusCameraOnPoint);

  const handleSelect = (regionId: string, isSelected: boolean) => {
    selectRegion(isSelected ? null : regionId);
    if (!isSelected && REGION_CENTERS[regionId]) {
      focusCameraOnPoint(REGION_CENTERS[regionId], 17);
    }
  };

  return (
    <BracketFrame variant="combo-d" className="p-3.5 overflow-hidden flex-1 min-h-36 flex flex-col">
      <div className="flex items-center justify-between">
        <HudSectionTitle>Anatomical ROIs</HudSectionTitle>
        <span className="text-[9px] font-mono text-slate-500">
          {MONITORED_REGIONS.length} tracked
        </span>
      </div>
      <div className="mt-2 flex-1 min-h-0 overflow-y-auto hud-scrollbar space-y-0.5">
        {MONITORED_REGIONS.map((regionId) => {
          const region = BRAIN_MODEL_REGISTRY.find((r) => r.id === regionId);
          if (!region) return null;
          const activity = regionActivity.get(regionId);
          const intensity = activity?.intensity ?? 0;
          const isActive = intensity > 0.05;
          const isSelected = selectedRegionId === regionId;
          const isHidden = hiddenRegionIds.has(regionId);
          const isIsolated = isolatedRegionId === regionId;
          const visStatus = isIsolated ? "isolated" as const : isHidden ? "hidden" as const : "visible" as const;
          return (
            <button key={regionId}
              onClick={() => handleSelect(regionId, isSelected)}
              className="w-full flex items-center gap-2 text-[11px] rounded-md px-1.5 py-1 transition-all hover:bg-white/[0.04] cursor-pointer"
              style={{
                backgroundColor: isSelected ? `${region.color}1c` : undefined,
                boxShadow: isSelected ? `inset 2px 0 0 ${region.color}` : undefined,
                opacity: isHidden ? 0.4 : 1,
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full shrink-0 transition-all duration-300"
                style={{
                  backgroundColor: isHidden ? `${region.color}20`
                    : isSelected ? region.color
                    : isActive ? region.color
                    : `${region.color}35`,
                  boxShadow: !isHidden && (isSelected || isActive) ? `0 0 7px ${region.color}` : "none",
                }}
              />
              <span className="truncate transition-colors duration-300"
                style={{
                  color: isHidden ? "#475569"
                    : isSelected ? "#ffffff"
                    : isActive ? "#e2e8f0"
                    : "#64748b",
                  textDecoration: isHidden ? "line-through" : undefined,
                }}
              >
                {region.name}
              </span>
              <div className="ml-auto flex items-center gap-1.5 shrink-0">
                <RegionVisibilityIcon status={visStatus} />
                {isActive && !isHidden && (
                  <span className="text-[9px] font-mono tabular-nums" style={{ color: region.color }}>
                    {Math.round(intensity * 100)}%
                  </span>
                )}
                <div className="w-10 h-1 rounded-full overflow-hidden"
                  style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
                >
                  <div className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(intensity * 100, 0)}%`,
                      backgroundColor: region.color,
                      opacity: isActive && !isHidden ? 1 : 0,
                    }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </BracketFrame>
  );
}

function SynapticActivityPanel() {
  const subscribeFire = useCallback((fire: () => void) => {
    let prev = useLiveStore.getState().totalEventCount;
    return useLiveStore.subscribe((state) => {
      const curr = state.totalEventCount;
      if (curr !== prev) {
        const diff = curr - prev;
        prev = curr;
        for (let i = 0; i < diff; i++) fire();
      }
    });
  }, []);

  return (
    <BracketFrame variant="detail-3" className="px-4 py-4 overflow-hidden shrink-0 flex flex-col" style={{ height: 220 }}>
      <HudSectionTitle>Synaptic Firing Density</HudSectionTitle>
      <div className="relative -mx-4 flex-1 flex items-center justify-center">
        <NeuralActivityRenderer onSubscribe={subscribeFire} />
      </div>
    </BracketFrame>
  );
}

function formatTimestamp(ts: string): string {
  return new Date(ts).toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function EventStreamPanel() {
  const c = useHudColor();
  const { recentEvents, selectedRegionId } = useLiveStore();
  const [category, setCategory] = useState<ClinicalEventCategory>("all");
  const [paused, setPaused] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const frozenEventsRef = useRef(recentEvents);
  const scrollRef = useRef<HTMLDivElement>(null);
  const userScrolledUp = useRef(false);

  if (!paused) {
    frozenEventsRef.current = recentEvents;
  }
  const sourceEvents = paused ? frozenEventsRef.current : recentEvents;

  const annotatedEvents = useMemo(() => {
    const byRegion = getFilteredEvents(sourceEvents, selectedRegionId);
    const mapped = byRegion.map((envelope) => ({
      envelope,
      annotation: formatClinicalEvent(envelope.event),
    }));
    const byCategory =
      category === "all"
        ? mapped
        : mapped.filter((item) => item.annotation.category === category);
    return byCategory.slice(-80);
  }, [sourceEvents, selectedRegionId, category]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || userScrolledUp.current || paused) return;
    el.scrollTop = el.scrollHeight;
  }, [annotatedEvents, paused]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    userScrolledUp.current = !(el.scrollHeight - el.scrollTop - el.clientHeight < 40);
  };

  return (
    <BracketFrame variant="detail-5" className="pointer-events-auto min-h-44 overflow-hidden flex-1" style={{ maxHeight: 340 }}>
      <div className="flex flex-col h-full">
        <div className="px-3 pt-2.5 pb-1.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <HudSectionTitle>
              Electrophysiology Log
              {selectedRegionId && <span className="text-indigo-400 ml-1">(ROI)</span>}
            </HudSectionTitle>
            <button
              onClick={() => setPaused((p) => !p)}
              className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider transition-all cursor-pointer"
              style={
                paused
                  ? {
                      color: "#fbbf24",
                      background: "rgba(245, 158, 11, 0.14)",
                      border: "1px solid rgba(245, 158, 11, 0.35)",
                    }
                  : {
                      color: "rgba(148, 163, 184, 0.7)",
                      border: "1px solid rgba(255, 255, 255, 0.08)",
                    }
              }
            >
              {paused ? "Paused" : "Live"}
            </button>
          </div>

          {/* Clinical Category filter chips */}
          <div className="flex items-center gap-1 mt-2">
            {(["all", "cortical", "limbic", "neurochem", "autonomic"] as ClinicalEventCategory[]).map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className="px-1.5 py-0.5 rounded text-[8px] font-mono uppercase tracking-wider transition-all cursor-pointer"
                  style={
                    active
                      ? {
                          color: "#f8fafc",
                          background: c(0.18),
                          border: `1px solid ${c(0.38)}`,
                        }
                      : {
                          color: "rgba(148, 163, 184, 0.55)",
                          border: "1px solid transparent",
                        }
                  }
                >
                  {cat}
                </button>
              );
            })}
          </div>
          <HudDivider />
        </div>

        <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto hud-scrollbar px-2 pb-2 space-y-0.5">
          {annotatedEvents.length === 0 ? (
            <div className="text-center py-6 text-slate-600 text-[11px] font-mono">
              Awaiting electrophysiological annotations...
            </div>
          ) : (
            annotatedEvents.map(({ envelope, annotation }) => {
              const isExpanded = expandedId === envelope.id;
              return (
                <div key={envelope.id} className="rounded transition-colors">
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : envelope.id)}
                    className="w-full text-left flex items-center gap-1.5 px-2 py-1 rounded hover:bg-white/[0.04] transition-colors cursor-pointer"
                    style={isExpanded ? { background: c(0.08) } : undefined}
                  >
                    <span className="text-[11px] shrink-0" style={{ color: annotation.color }}>
                      {annotation.glyph}
                    </span>
                    <span
                      className="text-[7.5px] font-mono uppercase px-1 py-px rounded shrink-0"
                      style={{
                        color: annotation.color,
                        background: `${annotation.color}16`,
                        border: `1px solid ${annotation.color}30`,
                      }}
                    >
                      {annotation.regionTag}
                    </span>
                    <span className="flex-1 min-w-0 text-[10.5px] text-slate-300 truncate">
                      {annotation.headline}
                    </span>
                    <span className="text-[8.5px] text-slate-500 font-mono tabular-nums shrink-0">
                      {formatTimestamp(envelope.received_at)}
                    </span>
                  </button>
                  {isExpanded && (
                    <div
                      className="mx-2 mb-1.5 mt-0.5 px-2.5 py-1.5 rounded text-[9.5px] font-mono text-slate-300 space-y-0.5"
                      style={{
                        background: "rgba(2, 6, 12, 0.78)",
                        border: `1px solid ${c(0.16)}`,
                      }}
                    >
                      <div className="flex items-center justify-between text-[8.5px] text-slate-400">
                        <span className="uppercase">{annotation.category} · {annotation.regionTag}</span>
                        <span>{formatTimestamp(envelope.received_at)}</span>
                      </div>
                      <div className="text-slate-200">{annotation.headline}</div>
                      {annotation.detail && (
                        <div className="text-slate-400 text-[9px]">{annotation.detail}</div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </BracketFrame>
  );
}

// ── Panel Map ──────────────────────────────────────────────────────────────

const PANEL_COMPONENTS: Record<string, React.ComponentType> = {
  "clinical-status": ClinicalNeuroStatusPanel,
  "vitals": LiveStatsPanel,
  "synaptic-activity": SynapticActivityPanel,
  "cognitive-state": CognitiveStatePanel,
  "regions": RegionsPanel,
  "radial": RadialPanel,
  "neurochemistry": NeurochemistryPanel,
  "traces": TracesPanel,
  "events": EventStreamPanel,
  "eeg-display": EEGDisplay,
  "brain-topo": BrainTopography,
  "hpa-stress": HPAAxisPanel,
  "affect-circuits": AffectCircuitsPanel,
  "dopamine-system": DopaminePanel,
  "circadian-rhythm": CircadianPanel,
  "cortical-cognitive": CognitivePanel,
  "mri-viewer": MRIViewer,
  "ct-scan": CTScanViewer,
  "pet-scan": PETScanViewer,
  "fmri-bold": FMRIViewer,
  "study-browser": StudyBrowserPanel,
  "global-workspace": GlobalWorkspacePanel,
  "executive-control": ExecutiveControlPanel,
  "decision-strategy": DecisionStrategyPanel,
  "social-brain": SocialBrainPanel,
  "cerebellar-system": CerebellarSystemPanel,
  "adapter-evolution": AdapterEvolutionPanel,
};

// ── Renderer ───────────────────────────────────────────────────────────────

export default function PanelRenderer({ panels }: { panels: string[] }) {
  return (
    <>
      {panels.map((id) => {
        const Component = PANEL_COMPONENTS[id];
        if (!Component) return null;
        return <Component key={id} />;
      })}
    </>
  );
}
