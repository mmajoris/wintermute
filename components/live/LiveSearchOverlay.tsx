"use client";

import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import { useLiveStore } from "@/lib/live-store";
import {
  useViewportStore,
  HUD_THEME_PRESETS,
  CAMERA_PRESETS,
  type CameraPreset,
  type HudThemePreset,
} from "@/lib/viewport-store";
import { searchNodes } from "@/data/mappings";
import { CATEGORY_COLORS } from "@/lib/constants";
import { REGION_CENTERS } from "@/lib/collection-mapping";
import { useHudColor } from "@/components/ui/hud-theme";
import type { BiologicalNode } from "@/lib/types";

interface PaletteItem {
  id: string;
  section: "Actions" | "Brain Regions & Collections";
  title: string;
  subtitle?: string;
  badge?: string;
  color: string;
  run: () => void;
}

export default function LiveSearchOverlay({
  onClose,
  onToggleAtlas,
  onToggleArchitecture,
}: {
  onClose: () => void;
  onToggleAtlas?: () => void;
  onToggleArchitecture?: () => void;
}) {
  const c = useHudColor();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectRegion = useLiveStore((s) => s.selectRegion);
  const vp = useViewportStore();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const quickActions: PaletteItem[] = useMemo(() => {
    const actions: PaletteItem[] = [
      {
        id: "act-sim",
        section: "Actions",
        title: vp.simulationActive ? "Stop Synthetic Mind Simulation" : "Launch Synthetic Mind Simulation",
        subtitle: "Stream realistic Molly thought ticks, sparks, EEG & neurochemistry",
        badge: "SIM",
        color: "#a78bfa",
        run: () => vp.toggleSimulation(),
      },
      {
        id: "act-xray",
        section: "Actions",
        title: vp.renderMode === "xray" ? "Switch to Volumetric Hologram Mode" : "Switch to X-Ray Deep-Structure Mode",
        subtitle: "Ghost cortical shell to spotlight subcortical nuclei",
        badge: "X",
        color: "#38bdf8",
        run: () => vp.setRenderMode(vp.renderMode === "xray" ? "hologram" : "xray"),
      },
      {
        id: "act-explode",
        section: "Actions",
        title: vp.explodedAmount > 0.1 ? "Collapse Exploded Anatomy" : "Explode Anatomical Brain Layers",
        subtitle: "Radially separate cortex, limbic core, cerebellum & brainstem",
        badge: "3D",
        color: "#f97316",
        run: () => vp.setExplodedAmount(vp.explodedAmount > 0.1 ? 0 : 0.72),
      },
      {
        id: "act-zen",
        section: "Actions",
        title: vp.zenMode ? "Exit Zen Immersion Mode" : "Enter Zen Fullscreen Brain Mode",
        subtitle: "Hide telemetry rails for uninterrupted 100% holographic viewport",
        badge: "H",
        color: "#22d3ee",
        run: () => vp.toggleZenMode(),
      },
      {
        id: "act-labels",
        section: "Actions",
        title: vp.showLabels ? "Hide 3D Anatomical Callouts" : "Show 3D Anatomical Callouts",
        subtitle: "Floating leader-line region indicators in 3D space",
        badge: "L",
        color: "#34d399",
        run: () => vp.setShowLabels(!vp.showLabels),
      },
      {
        id: "act-spin",
        section: "Actions",
        title: vp.spinPaused ? "Resume Brain Orbital Rotation" : "Pause Brain Orbital Rotation",
        subtitle: "Toggle continuous ambient turntable spin",
        badge: "SPACE",
        color: "#fbbf24",
        run: () => vp.toggleSpinPaused(),
      },
    ];

    if (onToggleAtlas) {
      actions.push({
        id: "act-atlas",
        section: "Actions",
        title: "Toggle Neural Atlas Dossier",
        subtitle: "Inspect neuroanatomy, Qdrant collections & computational modules",
        badge: "ATLAS",
        color: "#6366f1",
        run: onToggleAtlas,
      });
    }

    if (onToggleArchitecture) {
      actions.push({
        id: "act-arch",
        section: "Actions",
        title: "Toggle 7-Layer Computational Architecture Sheet",
        subtitle: "Explore Molly's survival-to-consciousness module hierarchy",
        badge: "ARCH",
        color: "#8b5cf6",
        run: onToggleArchitecture,
      });
    }

    // Camera Presets
    (["overview", "anterior", "lateral", "superior", "limbic"] as CameraPreset[]).forEach((key, idx) => {
      actions.push({
        id: `cam-${key}`,
        section: "Actions",
        title: `Camera: ${CAMERA_PRESETS[key].label}`,
        subtitle: "Smoothly glide orbital camera to anatomical viewpoint",
        badge: `${idx + 1}`,
        color: "#00d4eb",
        run: () => vp.setCameraPreset(key),
      });
    });

    // HUD Themes
    (["cyan", "neon", "bio", "clinical", "reactive"] as HudThemePreset[]).forEach((key) => {
      actions.push({
        id: `theme-${key}`,
        section: "Actions",
        title: `HUD Spectrum: ${HUD_THEME_PRESETS[key].label}`,
        subtitle: key === "reactive" ? "Dynamically adapts HUD accent to Molly's live emotional state" : "Apply HUD chromatic palette",
        badge: "THEME",
        color: HUD_THEME_PRESETS[key].hex,
        run: () => vp.setThemePreset(key),
      });
    });

    return actions;
  }, [vp, onToggleAtlas, onToggleArchitecture]);

  const items: PaletteItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matchedActions = q
      ? quickActions.filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            (a.subtitle?.toLowerCase().includes(q) ?? false) ||
            (a.badge?.toLowerCase().includes(q) ?? false)
        )
      : quickActions.slice(0, 8);

    const nodeItems: PaletteItem[] =
      q.length >= 2
        ? searchNodes(q)
            .slice(0, 12)
            .map((node: BiologicalNode) => ({
              id: `node-${node.id}`,
              section: "Brain Regions & Collections",
              title: node.name,
              subtitle: node.schemaMapping
                ? `${node.schemaMapping.collection} → ${node.schemaMapping.role}`
                : node.description,
              badge: node.category,
              color: CATEGORY_COLORS[node.category] ?? "#6366f1",
              run: () => {
                selectRegion(node.id);
                if (REGION_CENTERS[node.id]) {
                  vp.focusCameraOnPoint(REGION_CENTERS[node.id], 16);
                }
              },
            }))
        : [];

    return [...nodeItems, ...matchedActions];
  }, [query, quickActions, selectRegion, vp]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const executeItem = useCallback(
    (item: PaletteItem | undefined) => {
      if (!item) return;
      item.run();
      onClose();
    },
    [onClose]
  );

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (items.length > 0 ? (i + 1) % items.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => (items.length > 0 ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        executeItem(items[activeIndex]);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, items, activeIndex, executeItem]);

  return (
    <div className="fixed inset-0 z-100 flex items-start justify-center pt-[12vh] px-4">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-md" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, y: -12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.16 }}
        className="relative w-full max-w-xl overflow-hidden rounded-2xl wm-glass"
        style={{
          border: `1px solid ${c(0.28)}`,
          boxShadow: `0 24px 64px rgba(0, 0, 0, 0.78), 0 0 40px ${c(0.1)}`,
        }}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5" style={{ borderBottom: `1px solid ${c(0.12)}` }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={c(0.7)} strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search regions, Qdrant collections, camera views, themes, or actions..."
            className="flex-1 bg-transparent text-[13px] text-white placeholder:text-slate-500 outline-none"
          />
          <kbd
            className="text-[9px] font-mono px-1.5 py-0.5 rounded"
            style={{ background: c(0.08), border: `1px solid ${c(0.18)}`, color: c(0.7) }}
          >
            ESC
          </kbd>
        </div>

        {/* Results list */}
        <div className="max-h-[52vh] overflow-y-auto hud-scrollbar p-2 space-y-0.5">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs font-mono text-slate-500">
              No matching regions or commands for &ldquo;{query}&rdquo;
            </div>
          ) : (
            items.map((item, idx) => {
              const active = idx === activeIndex;
              const prevSection = idx > 0 ? items[idx - 1].section : null;
              const showSectionHeader = item.section !== prevSection;

              return (
                <div key={item.id}>
                  {showSectionHeader && (
                    <div className="px-2.5 pt-2 pb-1 text-[9px] font-mono uppercase tracking-[0.16em] text-slate-500">
                      {item.section}
                    </div>
                  )}
                  <button
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => executeItem(item)}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors"
                    style={{
                      background: active ? c(0.14) : "transparent",
                      border: `1px solid ${active ? c(0.32) : "transparent"}`,
                    }}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: item.color,
                        boxShadow: active ? `0 0 8px ${item.color}` : "none",
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-[12px] font-medium text-slate-100 truncate">
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                    {item.badge && (
                      <span
                        className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded shrink-0"
                        style={{
                          color: item.color,
                          background: `${item.color}18`,
                          border: `1px solid ${item.color}35`,
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div
          className="px-4 py-2 flex items-center justify-between text-[9.5px] font-mono text-slate-500"
          style={{ borderTop: `1px solid ${c(0.1)}`, background: "rgba(2, 5, 10, 0.55)" }}
        >
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Execute</span>
            <span>1–5 Camera</span>
            <span>X X-Ray</span>
            <span>H Zen</span>
          </div>
          <span style={{ color: c(0.65) }}>WINTERMUTE CMD</span>
        </div>
      </motion.div>
    </div>
  );
}
