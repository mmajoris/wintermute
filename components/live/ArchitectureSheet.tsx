"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useLiveStore } from "@/lib/live-store";
import { useViewportStore } from "@/lib/viewport-store";
import { REGION_CENTERS } from "@/lib/collection-mapping";
import { useHudColor } from "@/components/ui/hud-theme";
import { HudSectionTitle } from "./BracketFrame";

interface ClinicalCircuitNode {
  id: string;
  regionId: string;
  name: string;
  brodmann: string;
  role: string;
  color: string;
  layer: number;
}

const CLINICAL_CIRCUITS: ClinicalCircuitNode[] = [
  // L5: Large-Scale Cortical Networks
  {
    id: "cen",
    regionId: "left-hemisphere",
    name: "Central Executive Network (dlPFC / PPC)",
    brodmann: "BA 9, 46, 40",
    role: "Working memory maintenance, goal-directed control, cognitive flexibility, and verbal formulation.",
    color: "#34d399",
    layer: 5,
  },
  {
    id: "dmn",
    regionId: "left-hemisphere",
    name: "Default Mode Network (mPFC / PCC)",
    brodmann: "BA 10, 23, 31",
    role: "Autobiographical memory integration, self-referential simulation, and prospective planning.",
    color: "#a78bfa",
    layer: 5,
  },
  {
    id: "sn",
    regionId: "right-hemisphere",
    name: "Salience Network (aInsula / dACC)",
    brodmann: "BA 13, 24, 32",
    role: "Interoceptive salience detection, conflict monitoring, and dynamic DMN ↔ CEN switching.",
    color: "#fbbf24",
    layer: 5,
  },
  {
    id: "tpj",
    regionId: "right-hemisphere",
    name: "Mentalizing Circuit (TPJ / STS)",
    brodmann: "BA 39, 22",
    role: "Social perspective-taking, attribution of agency, and affective prosody appraisal.",
    color: "#f472b6",
    layer: 5,
  },
  // L4: Thalamocortical Gating & Interhemispheric Transfer
  {
    id: "thalamus-relay",
    regionId: "thalamus",
    name: "Thalamocortical Relay & TRN Pacemaker",
    brodmann: "ILN · TRN · MD",
    role: "Sensory-cortical gating, 8–13 Hz waking alpha rhythm, and 12–15 Hz NREM sleep spindles.",
    color: "#38bdf8",
    layer: 4,
  },
  {
    id: "callosum",
    regionId: "corpus-callosum",
    name: "Interhemispheric Commissure",
    brodmann: "Corpus Callosum",
    role: "Bihemispheric gamma phase synchrony and bilateral sensorimotor/executive coordination.",
    color: "#60a5fa",
    layer: 4,
  },
  // L3: Limbic & Episodic Memory Systems
  {
    id: "mtl",
    regionId: "hippocampus",
    name: "Hippocampal Formation (CA1 / CA3 / DG)",
    brodmann: "Archicortex · BA 28",
    role: "Trisynaptic pattern separation, theta-paced episodic encoding, and NREM sharp-wave ripple replay.",
    color: "#14b8a6",
    layer: 3,
  },
  {
    id: "amygdala-bnst",
    regionId: "amygdala",
    name: "Amygdala & Extended BNST Complex",
    brodmann: "BLA · CeA · BNST",
    role: "Rapid threat/salience tagging, fear conditioning, and sustained CRH-driven anxiety tone.",
    color: "#fb7185",
    layer: 3,
  },
  // L2: Basal Ganglia, Reward & Cerebellar Forward Models
  {
    id: "striatum",
    regionId: "caudate-nucleus",
    name: "Cortico-Striato-Thalamic Loops",
    brodmann: "Caudate · Putamen · GPi",
    role: "Direct (D1 Go) vs indirect (D2 No-Go) action gating and ventral goal-to-dorsal habit transfer.",
    color: "#c084fc",
    layer: 2,
  },
  {
    id: "mesolimbic",
    regionId: "nucleus-accumbens",
    name: "Mesolimbic Dopamine Axis (VTA / NAc)",
    brodmann: "VTA · SNc · NAc",
    role: "Reward prediction error signaling, exploratory drive, and dopaminergic plasticity gating.",
    color: "#818cf8",
    layer: 2,
  },
  {
    id: "cerebellum-fm",
    regionId: "cerebellum",
    name: "Cerebellar Forward-Model Comparator",
    brodmann: "Cerebellar Cortex · Dentate",
    role: "Sub-second temporal interval calibration, efference copy comparison, and prediction error minimization.",
    color: "#2dd4bf",
    layer: 2,
  },
  // L1: Hypothalamic, Neuromodulatory & Autonomic Brainstem
  {
    id: "hpa-scn",
    regionId: "hypothalamus",
    name: "Hypothalamic SCN & HPA Axis",
    brodmann: "SCN · PVN · Pituitary",
    role: "24-hour circadian pacing (Process C), homeostatic sleep drive (Process S), and cortisol stress cascade.",
    color: "#f59e0b",
    layer: 1,
  },
  {
    id: "brainstem-arousal",
    regionId: "pons",
    name: "Ascending Arousal Nuclei (LC / Raphe / BF)",
    brodmann: "Locus Coeruleus · DRN",
    role: "Noradrenergic gain control, serotonergic affective smoothing, and cholinergic cortical activation.",
    color: "#3b82f6",
    layer: 1,
  },
  {
    id: "autonomic-medulla",
    regionId: "medulla",
    name: "Medullary Autonomic & Vagal Complex",
    brodmann: "NTS · Dorsal Vagal (CN X)",
    role: "Sympathovagal balance, parasympathetic restorative tone, and allostatic stress buffering.",
    color: "#ef4444",
    layer: 1,
  },
];

const LAYER_LABELS: Record<number, string> = {
  5: "Large-Scale Cortical Networks",
  4: "Thalamocortical Gating & Commissural Binding",
  3: "Limbic & Medial Temporal Memory Systems",
  2: "Basal Ganglia, Mesolimbic & Cerebellar Loops",
  1: "Hypothalamic, Neuromodulatory & Autonomic Brainstem",
};
const LAYER_ORDER = [5, 4, 3, 2, 1];

export default function ArchitectureSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const c = useHudColor();
  const selectRegion = useLiveStore((s) => s.selectRegion);
  const selectedRegionId = useLiveStore((s) => s.selectedRegionId);
  const regionActivity = useLiveStore((s) => s.regionActivity);
  const focusCameraOnPoint = useViewportStore((s) => s.focusCameraOnPoint);

  const handleSelect = (regionId: string) => {
    selectRegion(regionId);
    if (REGION_CENTERS[regionId]) {
      focusCameraOnPoint(REGION_CENTERS[regionId], 17);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", stiffness: 360, damping: 38 }}
          className="fixed bottom-0 left-3.5 right-3.5 z-40 pointer-events-auto"
          style={{ height: "46vh", maxHeight: 430 }}
        >
          <div
            className="h-full flex flex-col overflow-hidden wm-glass rounded-t-2xl"
            style={{
              borderTop: `1px solid ${c(0.28)}`,
              borderLeft: `1px solid ${c(0.18)}`,
              borderRight: `1px solid ${c(0.18)}`,
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-3 shrink-0" style={{ borderBottom: `1px solid ${c(0.08)}` }}>
              <div className="flex items-center gap-3">
                <div className="w-8 h-0.5 rounded-full" style={{ background: c(0.2) }} />
                <HudSectionTitle>Functional Neuroanatomy &amp; Cortical Hierarchy</HudSectionTitle>
              </div>
              <button onClick={onClose} className="text-neutral-500 hover:text-neutral-300 transition-colors p-1 cursor-pointer">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Functional circuit hierarchy */}
            <div className="flex-1 overflow-y-auto hud-scrollbar px-6 py-4 space-y-1">
              {LAYER_ORDER.map((layer) => {
                const nodes = CLINICAL_CIRCUITS.filter((n) => n.layer === layer);
                return (
                  <div key={layer}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-[9px] uppercase tracking-widest font-bold" style={{ color: c(0.45) }}>
                        {LAYER_LABELS[layer]}
                      </span>
                      <div className="flex-1 h-px" style={{ background: c(0.08) }} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 mb-3">
                      {nodes.map((node) => {
                        const isHighlighted = selectedRegionId === node.regionId;
                        const act = regionActivity.get(node.regionId)?.intensity ?? 0;
                        return (
                          <button
                            key={node.id}
                            onClick={() => handleSelect(node.regionId)}
                            className="text-left p-3 rounded-lg transition-all duration-200 group cursor-pointer"
                            style={{
                              background: isHighlighted ? `${node.color}14` : c(0.03),
                              border: `1px solid ${isHighlighted ? `${node.color}45` : c(0.08)}`,
                              boxShadow: isHighlighted ? `0 0 16px ${node.color}18` : "none",
                            }}
                          >
                            <div className="flex items-center justify-between gap-2 mb-0.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{
                                    backgroundColor: act > 0.08 || isHighlighted ? node.color : c(0.25),
                                    boxShadow: act > 0.08 || isHighlighted ? `0 0 8px ${node.color}80` : "none",
                                  }}
                                />
                                <span className={`text-[10.5px] font-semibold truncate ${isHighlighted ? "text-white" : "text-slate-200 group-hover:text-white"}`}>
                                  {node.name}
                                </span>
                              </div>
                              {act > 0.05 && (
                                <span className="text-[8.5px] font-mono tabular-nums shrink-0" style={{ color: node.color }}>
                                  {Math.round(act * 100)}%
                                </span>
                              )}
                            </div>
                            <div className="text-[8px] font-mono text-slate-500 mb-1">
                              {node.brodmann}
                            </div>
                            <p className="text-[9.5px] leading-snug text-slate-400">
                              {node.role}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
