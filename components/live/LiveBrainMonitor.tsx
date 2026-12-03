"use client";

import { useState, useCallback, useEffect, useMemo, useRef, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { AnimatePresence, motion } from "framer-motion";
import * as THREE from "three";
import { useLiveStore } from "@/lib/live-store";
import {
  useViewportStore,
  HUD_THEME_PRESETS,
  CAMERA_PRESETS,
  type CameraPreset,
} from "@/lib/viewport-store";
import { startMindSimulation, stopMindSimulation } from "@/lib/mind-simulator";
import { LAYER_GROUPS } from "@/lib/brain-model-loader";
import { NeuralBrainViewProvider } from "./NeuralBrain3DViewer";
import NeuralBrain3DViewer from "./NeuralBrain3DViewer";
import NeuralEffects from "./NeuralEffects";
import NeuralMicroActivity from "./NeuralMicroActivity";
import NeuralPathways from "./NeuralPathways";
import NeuralSparks from "./NeuralSparks";
import CameraRig from "./CameraRig";
import HudRegionLabels from "./HudRegionLabels";
import LiveTopBar from "./LiveTopBar";
import LiveProcessPanel from "./LiveProcessPanel";
import LiveLeftPanel from "./LiveLeftPanel";
import AtlasDrawer from "./AtlasDrawer";
import ArchitectureSheet from "./ArchitectureSheet";
import LiveSearchOverlay from "./LiveSearchOverlay";
import ConsciousnessRibbon from "./ConsciousnessRibbon";
import RegionInspectorCard, { HoverReadoutPill } from "./RegionInspectorCard";
import SpatialControlDock, { type LayerKey } from "./SpatialControlDock";
import { HudThemeProvider, useHudColor } from "@/components/ui/hud-theme";
import { useEventStream } from "./useEventStream";

// Kept exported for backward compatibility if any external module imports it
export const renderOptionsRef = { showShader: true, showWireframe: false };

function RotatingBrain({ children }: { children?: React.ReactNode }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const { spinSpeed, spinPaused } = useViewportStore.getState();
    if (groupRef.current && !spinPaused) {
      groupRef.current.rotation.y += delta * spinSpeed;
    }
  });

  return (
    <group ref={groupRef}>
      <NeuralBrain3DViewer />
      {children}
    </group>
  );
}

function ConnectionBanner() {
  const c = useHudColor();
  const connected = useLiveStore((s) => s.connected);
  const connectionError = useLiveStore((s) => s.connectionError);
  const simulationActive = useViewportStore((s) => s.simulationActive);
  const setSimulationActive = useViewportStore((s) => s.setSimulationActive);

  if (connected || simulationActive) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="pointer-events-auto wm-glass rounded-xl px-4 py-2.5 flex items-center gap-3.5 max-w-md"
      style={{ border: `1px solid ${c(0.24)}` }}
    >
      <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
      <div className="min-w-0">
        <p className="text-[11px] font-mono text-slate-200 truncate">
          {connectionError ? "Telemetry acquisition disconnected" : "Awaiting live neurotelemetry acquisition..."}
        </p>
        <p className="text-[10px] text-slate-400">
          Standing by for active physiological stream — or run calibration baseline playback
        </p>
      </div>
      <button
        onClick={() => setSimulationActive(true)}
        className="shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-mono uppercase tracking-wider font-medium transition-all hover:brightness-125 cursor-pointer"
        style={{
          color: "#e0f2fe",
          background: "rgba(14, 165, 233, 0.22)",
          border: "1px solid rgba(56, 189, 248, 0.45)",
          boxShadow: "0 0 14px rgba(14, 165, 233, 0.2)",
        }}
      >
        Baseline Playback
      </button>
    </motion.div>
  );
}

function AmbientStageBackdrop({ r, g, b }: { r: number; g: number; b: number }) {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Calibrated HUD corner reticles */}
      <div
        className="absolute top-[74px] left-4 w-4 h-4 border-t border-l opacity-20"
        style={{ borderColor: `rgb(${r},${g},${b})` }}
      />
      <div
        className="absolute top-[74px] right-4 w-4 h-4 border-t border-r opacity-20"
        style={{ borderColor: `rgb(${r},${g},${b})` }}
      />
      <div
        className="absolute bottom-4 left-4 w-4 h-4 border-b border-l opacity-20"
        style={{ borderColor: `rgb(${r},${g},${b})` }}
      />
      <div
        className="absolute bottom-4 right-4 w-4 h-4 border-b border-r opacity-20"
        style={{ borderColor: `rgb(${r},${g},${b})` }}
      />
    </div>
  );
}

export default function LiveBrainMonitor() {
  const selectRegion = useLiveStore((s) => s.selectRegion);
  const selectedRegionId = useLiveStore((s) => s.selectedRegionId);
  const decayActivity = useLiveStore((s) => s.decayActivity);
  const hiddenRegionIds = useLiveStore((s) => s.hiddenRegionIds);
  const isolatedRegionId = useLiveStore((s) => s.isolatedRegionId);
  const isolateRegion = useLiveStore((s) => s.isolateRegion);
  const clearHiddenRegions = useLiveStore((s) => s.clearHiddenRegions);
  const connected = useLiveStore((s) => s.connected);
  const emotionalState = useLiveStore((s) => s.emotionalState);

  const themePreset = useViewportStore((s) => s.themePreset);
  const hudBrightness = useViewportStore((s) => s.hudBrightness);
  const leftRailOpen = useViewportStore((s) => s.leftRailOpen);
  const rightRailOpen = useViewportStore((s) => s.rightRailOpen);
  const setRightRailOpen = useViewportStore((s) => s.setRightRailOpen);
  const simulationActive = useViewportStore((s) => s.simulationActive);
  const setSimulationActive = useViewportStore((s) => s.setSimulationActive);

  const [activeLayers, setActiveLayers] = useState<Set<LayerKey>>(
    new Set<LayerKey>([
      "hemispheres",
      "cerebellum",
      "brainstem",
      "limbic",
      "basalGanglia",
      "deepStructures",
      "cranialNerves",
    ])
  );
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [architectureOpen, setArchitectureOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEventStream();

  // Automatically stop synthetic simulation if a real live VM stream connects
  useEffect(() => {
    if (connected && simulationActive) {
      setSimulationActive(false);
    }
  }, [connected, simulationActive, setSimulationActive]);

  // Run or stop synthetic mind simulator
  useEffect(() => {
    if (simulationActive && !connected) {
      startMindSimulation();
      return () => stopMindSimulation();
    }
    stopMindSimulation();
  }, [simulationActive, connected]);

  // Compute dynamic HUD RGB (supporting Mood-Reactive spectrum)
  const hudRgb = useMemo(() => {
    if (themePreset === "reactive" && emotionalState) {
      const v = emotionalState.valence; // -1..1
      const a = emotionalState.arousal; // 0..1
      if (v > 0.35) {
        return { r: 36, g: 224, b: 186 }; // warm bioluminescent teal
      }
      if (v < -0.25) {
        return { r: 244, g: 108, b: 122 }; // alert coral-rose
      }
      if (a > 0.62) {
        return { r: 162, g: 124, b: 255 }; // energized neural violet
      }
      return { r: 72, g: 196, b: 248 }; // calm lucid cyan
    }
    const p = HUD_THEME_PRESETS[themePreset];
    return { r: p.r, g: p.g, b: p.b };
  }, [themePreset, emotionalState]);

  // Power-user keyboard shortcuts
  useEffect(() => {
    const CAMERA_SHORTCUTS: Record<string, CameraPreset> = {
      "1": "overview",
      "2": "anterior",
      "3": "lateral",
      "4": "superior",
      "5": "limbic",
    };

    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }

      // Skip bare hotkeys when typing in inputs
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement | null)?.isContentEditable) {
        return;
      }

      if (e.key === "Escape") {
        if (searchOpen) setSearchOpen(false);
        else if (architectureOpen) setArchitectureOpen(false);
        else if (selectedRegionId) {
          selectRegion(null);
          isolateRegion(null);
        }
        return;
      }

      const vp = useViewportStore.getState();
      if (e.key === " ") {
        e.preventDefault();
        vp.toggleSpinPaused();
      } else if (e.key.toLowerCase() === "h") {
        vp.toggleZenMode();
      } else if (e.key.toLowerCase() === "l") {
        vp.setShowLabels(!vp.showLabels);
      } else if (e.key.toLowerCase() === "x") {
        vp.setRenderMode(vp.renderMode === "xray" ? "hologram" : "xray");
      } else if (CAMERA_SHORTCUTS[e.key]) {
        vp.setCameraPreset(CAMERA_SHORTCUTS[e.key]);
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [searchOpen, architectureOpen, selectedRegionId, selectRegion, isolateRegion]);

  useEffect(() => {
    if (!selectedRegionId) isolateRegion(null);
  }, [selectedRegionId, isolateRegion]);

  useEffect(() => {
    const interval = setInterval(() => {
      decayActivity();
    }, 50);
    return () => clearInterval(interval);
  }, [decayActivity]);

  const visibleIds = useMemo(() => {
    if (isolatedRegionId) return new Set([isolatedRegionId]);
    const ids = new Set<string>();
    for (const key of activeLayers) {
      for (const id of LAYER_GROUPS[key]) {
        if (!hiddenRegionIds.has(id)) ids.add(id);
      }
    }
    return ids;
  }, [activeLayers, hiddenRegionIds, isolatedRegionId]);

  const toggleLayer = useCallback(
    (key: LayerKey) => {
      setActiveLayers((prev) => {
        const next = new Set(prev);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      });
      isolateRegion(null);
    },
    [isolateRegion]
  );

  const showAll = useCallback(() => {
    setActiveLayers(new Set(Object.keys(LAYER_GROUPS) as LayerKey[]));
    clearHiddenRegions();
  }, [clearHiddenRegions]);

  const handleOpenAtlas = useCallback(() => {
    setAtlasOpen(true);
    setRightRailOpen(true);
  }, [setRightRailOpen]);

  const handleToggleAtlas = useCallback(() => {
    setAtlasOpen((prev) => {
      const next = !prev;
      if (next) setRightRailOpen(true);
      return next;
    });
  }, [setRightRailOpen]);

  return (
    <HudThemeProvider
      r={hudRgb.r}
      g={hudRgb.g}
      b={hudRgb.b}
      brightness={hudBrightness}
    >
      <div className="relative h-screen w-screen overflow-hidden select-none" style={{ background: "#030406" }}>
        {/* Layer 0: Calibrated HUD corner reticles */}
        <AmbientStageBackdrop r={hudRgb.r} g={hudRgb.g} b={hudRgb.b} />

        {/* Layer 1: Full-Bleed 100vw x 100vh Holographic 3D Brain Canvas */}
        <div className="fixed inset-0 z-10">
          <Canvas
            camera={{ position: CAMERA_PRESETS.overview.position, fov: 38 }}
            gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
            dpr={[1, 2]}
            className="w-full h-full"
            onPointerMissed={() => {
              selectRegion(null);
              isolateRegion(null);
            }}
          >
            <color attach="background" args={["#030406"]} />
            <fog attach="fog" args={["#030406", 44, 88]} />
            <ambientLight intensity={0.09} />

            <Suspense fallback={null}>
              <NeuralBrainViewProvider visibleIds={visibleIds}>
                <RotatingBrain>
                  <NeuralMicroActivity visibleRegions={visibleIds} />
                  <NeuralPathways visibleRegions={visibleIds} />
                  <NeuralSparks visibleRegions={visibleIds} />
                  <HudRegionLabels visibleRegions={visibleIds} />
                </RotatingBrain>
              </NeuralBrainViewProvider>
              <NeuralEffects />
            </Suspense>

            <CameraRig />
          </Canvas>
        </div>

        {/* Layer 2: Floating Spatial HUD Overlay */}
        <div className="relative z-20 h-full w-full pointer-events-none flex flex-col">
          {/* Top Command Header */}
          <div className="pointer-events-auto px-3.5 pt-3 shrink-0">
            <LiveTopBar
              atlasOpen={atlasOpen}
              onToggleAtlas={handleToggleAtlas}
              architectureOpen={architectureOpen}
              onToggleArchitecture={() => setArchitectureOpen((v) => !v)}
              onOpenSearch={() => setSearchOpen(true)}
            />
          </div>

          {/* Main Spatial Body: Floating Left Rail | Open 3D Stage | Floating Right Rail */}
          <div className="relative flex-1 min-h-0 flex items-stretch justify-between px-3.5 py-3 gap-3">
            {/* Floating Left Telemetry Rail */}
            <AnimatePresence initial={false}>
              {leftRailOpen && (
                <motion.aside
                  key="left-rail"
                  initial={{ x: -24, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: -24, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 360, damping: 34 }}
                  className="pointer-events-auto w-[296px] shrink-0 min-h-0 flex flex-col overflow-hidden wm-glass rounded-xl p-2.5"
                  style={{ border: `1px solid rgba(${hudRgb.r}, ${hudRgb.g}, ${hudRgb.b}, 0.18)` }}
                >
                  <LiveLeftPanel />
                </motion.aside>
              )}
            </AnimatePresence>

            {/* Center Open Spatial Stage Overlays */}
            <div className="relative flex-1 min-w-0 flex flex-col justify-between items-center py-0.5">
              {/* Top-Center: Connection Banner or Molly's Live Consciousness Ribbon */}
              <div className="w-full flex flex-col items-center gap-2">
                <AnimatePresence>
                  <ConnectionBanner />
                </AnimatePresence>
                <ConsciousnessRibbon />
              </div>

              {/* Bottom-Center: Hover Readout + Selected Region Spatial Inspector + Unified Control Dock */}
              <div className="w-full flex flex-col items-center gap-2.5 mt-auto">
                <div className="w-full flex items-end justify-between gap-3 px-1">
                  <div className="flex flex-col items-start gap-2">
                    <HoverReadoutPill />
                    <AnimatePresence>
                      {selectedRegionId && (
                        <RegionInspectorCard onOpenAtlas={handleOpenAtlas} />
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                <SpatialControlDock
                  activeLayers={activeLayers}
                  onToggleLayer={toggleLayer}
                  onShowAllLayers={showAll}
                />
              </div>
            </div>

            {/* Floating Right Telemetry / Atlas Rail */}
            <AnimatePresence initial={false}>
              {(rightRailOpen || atlasOpen) && (
                <motion.aside
                  key="right-rail"
                  initial={{ x: 24, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: 24, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 360, damping: 34 }}
                  className="pointer-events-auto w-[332px] shrink-0 min-h-0 flex flex-col overflow-hidden wm-glass rounded-xl p-2.5"
                  style={{ border: `1px solid rgba(${hudRgb.r}, ${hudRgb.g}, ${hudRgb.b}, 0.18)` }}
                >
                  <AnimatePresence mode="wait">
                    {atlasOpen ? (
                      <motion.div
                        key="atlas"
                        initial={{ opacity: 0, x: 16 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 16 }}
                        transition={{ duration: 0.18 }}
                        className="flex-1 min-h-0 flex flex-col"
                      >
                        <AtlasDrawer open onClose={() => setAtlasOpen(false)} />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="processes"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="flex-1 min-h-0 flex flex-col overflow-hidden"
                      >
                        <LiveProcessPanel />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.aside>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Architecture Bottom Sheet */}
        <ArchitectureSheet open={architectureOpen} onClose={() => setArchitectureOpen(false)} />

        {/* Upgraded Neural Command Palette */}
        {searchOpen && (
          <LiveSearchOverlay
            onClose={() => setSearchOpen(false)}
            onToggleAtlas={handleToggleAtlas}
            onToggleArchitecture={() => setArchitectureOpen((v) => !v)}
          />
        )}
      </div>
    </HudThemeProvider>
  );
}
