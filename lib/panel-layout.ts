import { create } from "zustand";
import { persist } from "zustand/middleware";

// ── Panel Registry ─────────────────────────────────────────────────────────

export interface PanelDef {
  id: string;
  label: string;
}

export const PANEL_REGISTRY: PanelDef[] = [
  { id: "clinical-status", label: "Bedside Clinical Status" },
  { id: "vitals", label: "Neurophysiological Vitals" },
  { id: "synaptic-activity", label: "Synaptic Firing Density" },
  { id: "cognitive-state", label: "Active Cortical Circuits" },
  { id: "regions", label: "Anatomical ROIs" },
  { id: "radial", label: "Neurotransmitter Balance" },
  { id: "neurochemistry", label: "Neurochemistry & Assay" },
  { id: "traces", label: "Neuromodulator Traces" },
  { id: "events", label: "Electrophysiology Log" },
  { id: "eeg-display", label: "EEG Bipolar Monitor" },
  { id: "brain-topo", label: "qEEG Scalp Topography" },
  { id: "hpa-stress", label: "HPA Axis & Stress" },
  { id: "affect-circuits", label: "Affective Circuits" },
  { id: "dopamine-system", label: "Mesolimbic Dopamine" },
  { id: "circadian-rhythm", label: "Circadian & Homeostasis" },
  { id: "cortical-cognitive", label: "Cognitive & Memory" },
  { id: "mri-viewer", label: "Structural MRI" },
  { id: "ct-scan", label: "Head CT" },
  { id: "pet-scan", label: "Molecular PET" },
  { id: "fmri-bold", label: "fMRI BOLD Contrast" },
  { id: "study-browser", label: "Imaging Studies" },
  { id: "global-workspace", label: "Global Workspace & SN" },
  { id: "executive-control", label: "Executive Control" },
  { id: "decision-strategy", label: "Basal Ganglia & Value" },
  { id: "social-brain", label: "Social & Mentalizing" },
  { id: "cerebellar-system", label: "Cerebellar Forward Model" },
  { id: "adapter-evolution", label: "Synaptic Plasticity & LTP" },
];

export function getPanelLabel(id: string): string {
  return PANEL_REGISTRY.find((p) => p.id === id)?.label ?? id;
}

// ── Layout Types ───────────────────────────────────────────────────────────

export interface PanelTab {
  id: string;
  label: string;
  icon?: string;
  panels: string[];
}

export type Side = "left" | "right";

export interface SidebarLayout {
  left: PanelTab[];
  right: PanelTab[];
  activeLeft: string;
  activeRight: string;
}

const DEFAULT_LAYOUT: SidebarLayout = {
  left: [
    {
      id: "default",
      label: "Clinical",
      icon: "medical",
      panels: ["clinical-status", "vitals", "regions"],
    },
    {
      id: "limbic",
      label: "Limbic",
      icon: "brain",
      panels: ["affect-circuits", "hpa-stress", "dopamine-system", "adapter-evolution"],
    },
    {
      id: "executive",
      label: "Executive",
      icon: "hierarchy",
      panels: ["executive-control", "decision-strategy", "social-brain", "global-workspace"],
    },
    {
      id: "structural",
      label: "Structural",
      icon: "layers",
      panels: ["mri-viewer", "ct-scan"],
    },
  ],
  right: [
    {
      id: "default",
      label: "EEG / Assay",
      icon: "waveform",
      panels: ["eeg-display", "neurochemistry", "events"],
    },
    {
      id: "qeeg",
      label: "qEEG",
      icon: "grid",
      panels: ["brain-topo", "radial", "traces"],
    },
    {
      id: "functional",
      label: "Functional",
      icon: "crosshair",
      panels: ["fmri-bold", "pet-scan"],
    },
    {
      id: "circadian",
      label: "Circadian",
      icon: "network",
      panels: ["circadian-rhythm", "cortical-cognitive", "cerebellar-system"],
    },
    {
      id: "studies",
      label: "Studies",
      icon: "document",
      panels: ["study-browser"],
    },
  ],
  activeLeft: "default",
  activeRight: "default",
};

// ── Zustand Store ──────────────────────────────────────────────────────────

interface PanelLayoutStore extends SidebarLayout {
  setActiveTab: (side: Side, tabId: string) => void;
  updateTabPanels: (side: Side, tabId: string, panels: string[]) => void;
  renameTab: (side: Side, tabId: string, label: string) => void;
  addTab: (side: Side, label: string) => void;
  removeTab: (side: Side, tabId: string) => void;
  movePanel: (side: Side, tabId: string, panelId: string, direction: "up" | "down") => void;
  resetToDefault: () => void;
}

export const usePanelLayout = create<PanelLayoutStore>()(
  persist(
    (set) => ({
      ...DEFAULT_LAYOUT,

      setActiveTab: (side, tabId) =>
        set((s) => (side === "left" ? { activeLeft: tabId } : { activeRight: tabId })),

      updateTabPanels: (side, tabId, panels) =>
        set((s) => ({
          [side]: s[side].map((t) => (t.id === tabId ? { ...t, panels } : t)),
        })),

      renameTab: (side, tabId, label) =>
        set((s) => ({
          [side]: s[side].map((t) => (t.id === tabId ? { ...t, label } : t)),
        })),

      addTab: (side, label) => {
        const id = `tab_${Date.now()}`;
        set((s) => ({
          [side]: [...s[side], { id, label, panels: [] }],
          ...(side === "left" ? { activeLeft: id } : { activeRight: id }),
        }));
      },

      removeTab: (side, tabId) =>
        set((s) => {
          if (tabId === "default") return s;
          const tabs = s[side].filter((t) => t.id !== tabId);
          if (tabs.length === 0) return s;
          const activeKey = side === "left" ? "activeLeft" : "activeRight";
          const currentActive = s[activeKey];
          return {
            [side]: tabs,
            [activeKey]: currentActive === tabId ? tabs[0].id : currentActive,
          };
        }),

      movePanel: (side, tabId, panelId, direction) =>
        set((s) => ({
          [side]: s[side].map((t) => {
            if (t.id !== tabId) return t;
            const idx = t.panels.indexOf(panelId);
            if (idx === -1) return t;
            const swapIdx = direction === "up" ? idx - 1 : idx + 1;
            if (swapIdx < 0 || swapIdx >= t.panels.length) return t;
            const panels = [...t.panels];
            [panels[idx], panels[swapIdx]] = [panels[swapIdx], panels[idx]];
            return { ...t, panels };
          }),
        })),

      resetToDefault: () => set(DEFAULT_LAYOUT),
    }),
    {
      name: "wintermute:panel-layout",
      version: 8,
      migrate: (persisted: unknown, version: number) => {
        if (version < 8) {
          return DEFAULT_LAYOUT;
        }
        return persisted as PanelLayoutStore;
      },
    },
  ),
);

// ── Helpers ────────────────────────────────────────────────────────────────

export function getActiveTabs(side: Side, state: SidebarLayout) {
  return side === "left" ? state.left : state.right;
}

export function getActiveTabId(side: Side, state: SidebarLayout) {
  return side === "left" ? state.activeLeft : state.activeRight;
}
