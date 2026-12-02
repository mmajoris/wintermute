import { create } from "zustand";
import { persist } from "zustand/middleware";

export type RenderMode = "hologram" | "xray" | "flux" | "wireframe";
export type CameraPreset = "overview" | "anterior" | "lateral" | "superior" | "limbic";
export type HudThemePreset = "cyan" | "neon" | "bio" | "clinical" | "reactive";

export interface HudRgb {
  r: number;
  g: number;
  b: number;
  label: string;
  hex: string;
}

export const HUD_THEME_PRESETS: Record<HudThemePreset, HudRgb> = {
  cyan: { r: 0, g: 212, b: 235, label: "Wintermute Cyan", hex: "#00d4eb" },
  neon: { r: 155, g: 118, b: 255, label: "Neural Violet", hex: "#9b76ff" },
  bio: { r: 32, g: 224, b: 168, label: "Bio Emerald", hex: "#20e0a8" },
  clinical: { r: 245, g: 172, b: 66, label: "Clinical Amber", hex: "#f5ac42" },
  reactive: { r: 96, g: 185, b: 255, label: "Mood Reactive", hex: "#60b9ff" },
};

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: Record<CameraPreset, CameraPose & { label: string; short: string }> = {
  overview: {
    label: "3/4 Orbital",
    short: "3/4",
    position: [12, 13, 33],
    target: [0, 8.2, 0],
  },
  anterior: {
    label: "Anterior (PFC)",
    short: "Front",
    position: [0, 9.5, 34],
    target: [0, 8.5, 0],
  },
  lateral: {
    label: "Left Lateral",
    short: "Side",
    position: [-34, 9.5, 2],
    target: [0, 8.5, 0],
  },
  superior: {
    label: "Dorsal Superior",
    short: "Top",
    position: [0, 39, 6],
    target: [0, 8.5, 0],
  },
  limbic: {
    label: "Limbic Core",
    short: "Core",
    position: [8, 9, 17],
    target: [-1, 6.8, 0.8],
  },
};

export interface ViewportStore {
  // 3D Rendering
  renderMode: RenderMode;
  showLabels: boolean;
  showAura: boolean;
  explodedAmount: number;
  cortexOpacity: number;
  spinSpeed: number;
  spinPaused: boolean;

  // Camera choreography
  cameraPreset: CameraPreset;
  cameraTransitionId: number;
  cameraFocusTarget: [number, number, number] | null;
  cameraFocusPosition: [number, number, number] | null;

  // HUD Theme & Layout
  themePreset: HudThemePreset;
  hudBrightness: number;
  leftRailOpen: boolean;
  rightRailOpen: boolean;
  zenMode: boolean;

  // Simulation mode (safe local synthetic stream when Molly VM is offline or for exploration)
  simulationActive: boolean;

  // Actions
  setRenderMode: (mode: RenderMode) => void;
  setShowLabels: (show: boolean) => void;
  setShowAura: (show: boolean) => void;
  setExplodedAmount: (amount: number) => void;
  setCortexOpacity: (opacity: number) => void;
  setSpinSpeed: (speed: number) => void;
  toggleSpinPaused: () => void;
  setCameraPreset: (preset: CameraPreset) => void;
  focusCameraOnPoint: (target: [number, number, number], distance?: number) => void;
  setThemePreset: (preset: HudThemePreset) => void;
  setHudBrightness: (brightness: number) => void;
  toggleLeftRail: () => void;
  toggleRightRail: () => void;
  setRightRailOpen: (open: boolean) => void;
  toggleZenMode: () => void;
  setSimulationActive: (active: boolean) => void;
  toggleSimulation: () => void;
}

export const useViewportStore = create<ViewportStore>()(
  persist(
    (set) => ({
      renderMode: "hologram",
      showLabels: true,
      showAura: true,
      explodedAmount: 0,
      cortexOpacity: 1,
      spinSpeed: 0.06,
      spinPaused: false,

      cameraPreset: "overview",
      cameraTransitionId: 0,
      cameraFocusTarget: null,
      cameraFocusPosition: null,

      themePreset: "cyan",
      hudBrightness: 1.05,
      leftRailOpen: true,
      rightRailOpen: true,
      zenMode: false,

      simulationActive: false,

      setRenderMode: (renderMode) => set({ renderMode }),
      setShowLabels: (showLabels) => set({ showLabels }),
      setShowAura: (showAura) => set({ showAura }),
      setExplodedAmount: (explodedAmount) =>
        set({ explodedAmount: Math.max(0, Math.min(1, explodedAmount)) }),
      setCortexOpacity: (cortexOpacity) =>
        set({ cortexOpacity: Math.max(0.08, Math.min(1, cortexOpacity)) }),
      setSpinSpeed: (spinSpeed) => set({ spinSpeed }),
      toggleSpinPaused: () => set((s) => ({ spinPaused: !s.spinPaused })),

      setCameraPreset: (preset) =>
        set((s) => ({
          cameraPreset: preset,
          cameraFocusTarget: CAMERA_PRESETS[preset].target,
          cameraFocusPosition: CAMERA_PRESETS[preset].position,
          cameraTransitionId: s.cameraTransitionId + 1,
        })),

      focusCameraOnPoint: (target, distance = 15) =>
        set((s) => {
          const [tx, ty, tz] = target;
          // Compute an attractive oblique offset framing the region
          const dirX = tx === 0 ? 0.55 : Math.sign(tx) * 0.7;
          const dirY = 0.28;
          const dirZ = 0.85;
          const len = Math.hypot(dirX, dirY, dirZ) || 1;
          const pos: [number, number, number] = [
            tx + (dirX / len) * distance,
            ty + (dirY / len) * distance,
            tz + (dirZ / len) * distance,
          ];
          return {
            cameraFocusTarget: target,
            cameraFocusPosition: pos,
            cameraTransitionId: s.cameraTransitionId + 1,
          };
        }),

      setThemePreset: (themePreset) => set({ themePreset }),
      setHudBrightness: (hudBrightness) =>
        set({ hudBrightness: Math.max(0.25, Math.min(2.0, hudBrightness)) }),
      toggleLeftRail: () =>
        set((s) => ({ leftRailOpen: !s.leftRailOpen, zenMode: false })),
      toggleRightRail: () =>
        set((s) => ({ rightRailOpen: !s.rightRailOpen, zenMode: false })),
      setRightRailOpen: (rightRailOpen) => set({ rightRailOpen }),
      toggleZenMode: () =>
        set((s) => {
          const nextZen = !s.zenMode;
          return {
            zenMode: nextZen,
            leftRailOpen: !nextZen,
            rightRailOpen: !nextZen,
          };
        }),
      setSimulationActive: (simulationActive) => set({ simulationActive }),
      toggleSimulation: () => set((s) => ({ simulationActive: !s.simulationActive })),
    }),
    {
      name: "wintermute:viewport-prefs",
      version: 1,
      partialize: (s) => ({
        renderMode: s.renderMode,
        showLabels: s.showLabels,
        showAura: s.showAura,
        themePreset: s.themePreset,
        hudBrightness: s.hudBrightness,
        spinSpeed: s.spinSpeed,
      }),
    }
  )
);
