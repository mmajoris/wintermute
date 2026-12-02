"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useHudColor } from "@/components/ui/hud-theme";
import {
  useViewportStore,
  CAMERA_PRESETS,
  HUD_THEME_PRESETS,
  type CameraPreset,
  type RenderMode,
  type HudThemePreset,
} from "@/lib/viewport-store";
import { LAYER_GROUPS } from "@/lib/brain-model-loader";

export type LayerKey = keyof typeof LAYER_GROUPS;

export const LAYER_TOGGLE_CONFIG: { key: LayerKey; label: string; color: string }[] = [
  { key: "hemispheres", label: "Cortex", color: "#6366f1" },
  { key: "cerebellum", label: "Cerebellum", color: "#8b5cf6" },
  { key: "brainstem", label: "Brainstem", color: "#ec4899" },
  { key: "limbic", label: "Limbic", color: "#f97316" },
  { key: "deepStructures", label: "Deep", color: "#38bdf8" },
  { key: "basalGanglia", label: "Basal Ganglia", color: "#fb923c" },
  { key: "cranialNerves", label: "Nerves", color: "#22c55e" },
];

const RENDER_MODES: { id: RenderMode; label: string }[] = [
  { id: "hologram", label: "Holo" },
  { id: "xray", label: "X-Ray" },
  { id: "flux", label: "Flux" },
  { id: "wireframe", label: "Wire" },
];

const CAMERA_KEYS: CameraPreset[] = ["overview", "anterior", "lateral", "superior", "limbic"];
const THEME_KEYS: HudThemePreset[] = ["cyan", "neon", "bio", "clinical", "reactive"];

type PopoverKind = "layers" | "optics" | null;

export default function SpatialControlDock({
  activeLayers,
  onToggleLayer,
  onShowAllLayers,
}: {
  activeLayers: Set<LayerKey>;
  onToggleLayer: (k: LayerKey) => void;
  onShowAllLayers: () => void;
}) {
  const c = useHudColor();
  const [openPopover, setOpenPopover] = useState<PopoverKind>(null);
  const dockRef = useRef<HTMLDivElement>(null);

  const renderMode = useViewportStore((s) => s.renderMode);
  const setRenderMode = useViewportStore((s) => s.setRenderMode);
  const showLabels = useViewportStore((s) => s.showLabels);
  const setShowLabels = useViewportStore((s) => s.setShowLabels);
  const showAura = useViewportStore((s) => s.showAura);
  const setShowAura = useViewportStore((s) => s.setShowAura);
  const explodedAmount = useViewportStore((s) => s.explodedAmount);
  const setExplodedAmount = useViewportStore((s) => s.setExplodedAmount);
  const cortexOpacity = useViewportStore((s) => s.cortexOpacity);
  const setCortexOpacity = useViewportStore((s) => s.setCortexOpacity);
  const spinSpeed = useViewportStore((s) => s.spinSpeed);
  const setSpinSpeed = useViewportStore((s) => s.setSpinSpeed);
  const spinPaused = useViewportStore((s) => s.spinPaused);
  const toggleSpinPaused = useViewportStore((s) => s.toggleSpinPaused);
  const cameraPreset = useViewportStore((s) => s.cameraPreset);
  const setCameraPreset = useViewportStore((s) => s.setCameraPreset);
  const themePreset = useViewportStore((s) => s.themePreset);
  const setThemePreset = useViewportStore((s) => s.setThemePreset);
  const hudBrightness = useViewportStore((s) => s.hudBrightness);
  const setHudBrightness = useViewportStore((s) => s.setHudBrightness);

  // Close popovers when clicking outside
  useEffect(() => {
    if (!openPopover) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    window.addEventListener("mousedown", handlePointerDown);
    return () => window.removeEventListener("mousedown", handlePointerDown);
  }, [openPopover]);

  return (
    <div ref={dockRef} className="relative flex flex-col items-center pointer-events-none">
      {/* Popover Tray above the dock */}
      <AnimatePresence>
        {openPopover === "layers" && (
          <motion.div
            key="layers-pop"
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="pointer-events-auto mb-2.5 wm-glass rounded-xl p-3 w-[440px] max-w-[calc(100vw-2rem)]"
            style={{ border: `1px solid ${c(0.24)}` }}
          >
            <div className="flex items-center justify-between mb-2">
              <span
                className="text-[9.5px] font-mono uppercase tracking-[0.14em] font-medium"
                style={{ color: c(0.85) }}
              >
                Anatomical Layers ({activeLayers.size}/{LAYER_TOGGLE_CONFIG.length})
              </span>
              <button
                onClick={onShowAllLayers}
                className="text-[9.5px] font-mono text-neutral-400 hover:text-white transition-colors"
              >
                Reset All
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {LAYER_TOGGLE_CONFIG.map(({ key, label, color }) => {
                const active = activeLayers.has(key);
                return (
                  <button
                    key={key}
                    onClick={() => onToggleLayer(key)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10.5px] font-medium transition-all"
                    style={{
                      background: active ? `${color}1c` : "rgba(255,255,255,0.025)",
                      color: active ? color : "#64748b",
                      border: `1px solid ${active ? `${color}50` : "rgba(255,255,255,0.06)"}`,
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: active ? color : "#334155",
                        boxShadow: active ? `0 0 6px ${color}` : "none",
                      }}
                    />
                    {label}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {openPopover === "optics" && (
          <motion.div
            key="optics-pop"
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="pointer-events-auto mb-2.5 wm-glass rounded-xl p-3.5 w-[340px] max-w-[calc(100vw-2rem)] space-y-3"
            style={{ border: `1px solid ${c(0.24)}` }}
          >
            {/* Theme Palette */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className="text-[9.5px] font-mono uppercase tracking-[0.14em]"
                  style={{ color: c(0.85) }}
                >
                  HUD Spectrum
                </span>
                <span className="text-[9.5px] font-mono text-neutral-400">
                  {HUD_THEME_PRESETS[themePreset].label}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {THEME_KEYS.map((key) => {
                  const preset = HUD_THEME_PRESETS[key];
                  const active = themePreset === key;
                  return (
                    <button
                      key={key}
                      onClick={() => setThemePreset(key)}
                      className="flex flex-col items-center gap-1 py-1.5 rounded-md transition-all"
                      style={{
                        background: active ? `${preset.hex}20` : "rgba(255,255,255,0.025)",
                        border: `1px solid ${active ? `${preset.hex}75` : "rgba(255,255,255,0.06)"}`,
                      }}
                    >
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{
                          background:
                            key === "reactive"
                              ? "conic-gradient(#00d4eb, #a78bfa, #34d399, #f5ac42, #00d4eb)"
                              : preset.hex,
                          boxShadow: active ? `0 0 8px ${preset.hex}` : "none",
                        }}
                      />
                      <span className="text-[8.5px] font-mono uppercase text-slate-300">
                        {key === "reactive" ? "Mood" : key}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sliders */}
            <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
              <div className="flex items-center gap-3">
                <span className="text-[9.5px] font-mono uppercase text-neutral-400 w-20 shrink-0">
                  Cortex Glass
                </span>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.02"
                  value={cortexOpacity}
                  onChange={(e) => setCortexOpacity(parseFloat(e.target.value))}
                  className="wm-slider flex-1"
                />
                <span className="text-[9.5px] font-mono tabular-nums text-slate-300 w-8 text-right">
                  {Math.round(cortexOpacity * 100)}%
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[9.5px] font-mono uppercase text-neutral-400 w-20 shrink-0">
                  Orbit Speed
                </span>
                <input
                  type="range"
                  min="0"
                  max="0.4"
                  step="0.01"
                  value={spinSpeed}
                  onChange={(e) => setSpinSpeed(parseFloat(e.target.value))}
                  className="wm-slider flex-1"
                />
                <span className="text-[9.5px] font-mono tabular-nums text-slate-300 w-8 text-right">
                  {spinSpeed.toFixed(2)}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[9.5px] font-mono uppercase text-neutral-400 w-20 shrink-0">
                  HUD Glow
                </span>
                <input
                  type="range"
                  min="0.3"
                  max="2.0"
                  step="0.05"
                  value={hudBrightness}
                  onChange={(e) => setHudBrightness(parseFloat(e.target.value))}
                  className="wm-slider flex-1"
                />
                <span className="text-[9.5px] font-mono tabular-nums text-slate-300 w-8 text-right">
                  {hudBrightness.toFixed(1)}
                </span>
              </div>
            </div>

            {/* Orbital Aura toggle */}
            <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
              <span className="text-[9.5px] font-mono uppercase text-neutral-400">
                Orbital Telemetry Field
              </span>
              <button
                onClick={() => setShowAura(!showAura)}
                className="px-2.5 py-0.5 rounded text-[9.5px] font-mono uppercase transition-all"
                style={{
                  color: showAura ? c(0.95) : "#64748b",
                  background: showAura ? c(0.14) : "rgba(255,255,255,0.03)",
                  border: `1px solid ${showAura ? c(0.35) : "rgba(255,255,255,0.08)"}`,
                }}
              >
                {showAura ? "ON" : "OFF"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Floating Spatial Dock */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.35 }}
        className="pointer-events-auto wm-glass rounded-2xl px-2.5 py-1.5 flex items-center gap-2 flex-wrap justify-center max-w-[calc(100vw-2rem)]"
        style={{ border: `1px solid ${c(0.22)}` }}
      >
        {/* Camera Presets */}
        <div className="flex items-center gap-0.5 bg-white/[0.03] rounded-lg p-0.5 border border-white/[0.05]">
          {CAMERA_KEYS.map((key, idx) => {
            const active = cameraPreset === key;
            return (
              <button
                key={key}
                onClick={() => setCameraPreset(key)}
                title={`${CAMERA_PRESETS[key].label} (${idx + 1})`}
                className="px-2 py-1 rounded-md text-[10px] font-mono transition-all"
                style={
                  active
                    ? {
                        color: "#f8fafc",
                        background: c(0.2),
                        boxShadow: `inset 0 0 0 1px ${c(0.4)}`,
                      }
                    : {
                        color: "rgba(148, 163, 184, 0.72)",
                      }
                }
              >
                {CAMERA_PRESETS[key].short}
              </button>
            );
          })}
        </div>

        <div className="w-px h-4 bg-white/[0.08]" />

        {/* Render Mode */}
        <div className="flex items-center gap-0.5 bg-white/[0.03] rounded-lg p-0.5 border border-white/[0.05]">
          {RENDER_MODES.map((m) => {
            const active = renderMode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setRenderMode(m.id)}
                className="px-2 py-1 rounded-md text-[10px] font-mono transition-all"
                style={
                  active
                    ? {
                        color: "#f8fafc",
                        background: c(0.2),
                        boxShadow: `inset 0 0 0 1px ${c(0.4)}`,
                      }
                    : {
                        color: "rgba(148, 163, 184, 0.72)",
                      }
                }
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="w-px h-4 bg-white/[0.08]" />

        {/* Exploded Anatomy inline slider */}
        <div className="flex items-center gap-2 px-1.5" title="Explode anatomical brain layers radially">
          <span
            className="text-[9.5px] font-mono uppercase tracking-wider"
            style={{ color: explodedAmount > 0.01 ? c(0.95) : "rgba(148,163,184,0.7)" }}
          >
            Explode
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={explodedAmount}
            onChange={(e) => setExplodedAmount(parseFloat(e.target.value))}
            className="wm-slider w-16"
          />
          {explodedAmount > 0.01 && (
            <button
              onClick={() => setExplodedAmount(0)}
              className="text-[9px] font-mono text-neutral-400 hover:text-white tabular-nums"
              title="Reset exploded anatomy"
            >
              {Math.round(explodedAmount * 100)}%
            </button>
          )}
        </div>

        <div className="w-px h-4 bg-white/[0.08]" />

        {/* Layers popover button */}
        <button
          onClick={() => setOpenPopover((p) => (p === "layers" ? null : "layers"))}
          className="px-2.5 py-1 rounded-lg text-[10px] font-mono flex items-center gap-1.5 transition-all"
          style={
            openPopover === "layers" || activeLayers.size < LAYER_TOGGLE_CONFIG.length
              ? {
                  color: c(0.95),
                  background: c(0.14),
                  border: `1px solid ${c(0.32)}`,
                }
              : {
                  color: "rgba(148, 163, 184, 0.8)",
                  border: "1px solid transparent",
                }
          }
        >
          <span>Layers</span>
          <span className="text-[9px] tabular-nums opacity-75">
            {activeLayers.size}/{LAYER_TOGGLE_CONFIG.length}
          </span>
        </button>

        {/* 3D Labels toggle */}
        <button
          onClick={() => setShowLabels(!showLabels)}
          title="Toggle 3D anatomical callouts (L)"
          className="px-2 py-1 rounded-lg text-[10px] font-mono transition-all"
          style={
            showLabels
              ? {
                  color: c(0.95),
                  background: c(0.14),
                  border: `1px solid ${c(0.3)}`,
                }
              : {
                  color: "rgba(148, 163, 184, 0.55)",
                  border: "1px solid transparent",
                }
          }
        >
          Labels
        </button>

        {/* Spin Play/Pause */}
        <button
          onClick={toggleSpinPaused}
          title={spinPaused ? "Resume orbital spin (Space)" : "Pause orbital spin (Space)"}
          className="w-7 h-7 rounded-lg flex items-center justify-center transition-all hover:bg-white/[0.06]"
          style={{
            color: spinPaused ? "#f59e0b" : c(0.85),
          }}
        >
          {spinPaused ? (
            <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="6,4 20,12 6,20" />
            </svg>
          ) : (
            <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          )}
        </button>

        {/* Optics / Spectrum popover button */}
        <button
          onClick={() => setOpenPopover((p) => (p === "optics" ? null : "optics"))}
          title="HUD Spectrum, Cortex Glass & Optics"
          className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
          style={
            openPopover === "optics"
              ? {
                  color: c(0.95),
                  background: c(0.16),
                  border: `1px solid ${c(0.35)}`,
                }
              : {
                  color: "rgba(148, 163, 184, 0.8)",
                  border: "1px solid transparent",
                }
          }
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" />
          </svg>
        </button>
      </motion.div>
    </div>
  );
}
