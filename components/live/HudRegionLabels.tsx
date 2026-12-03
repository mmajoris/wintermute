"use client";

import { useMemo } from "react";
import { Html, Line } from "@react-three/drei";
import { useLiveStore } from "@/lib/live-store";
import { useViewportStore } from "@/lib/viewport-store";
import { REGION_CENTERS } from "@/lib/collection-mapping";
import { BRAIN_MODEL_REGISTRY } from "@/lib/brain-model-loader";
import {
  TRUE_BRAIN_CENTER,
  TRUE_MESH_CENTERS,
  getExplosionOffset,
} from "@/lib/brain-explosion";
import * as THREE from "three";

const MAX_LABELS = 4;
const ACTIVITY_THRESHOLD = 0.35;
const LEADER_OFFSET = 2.6;

export default function HudRegionLabels({ visibleRegions }: { visibleRegions: Set<string> }) {
  const showLabels = useViewportStore((s) => s.showLabels);
  const explodedAmount = useViewportStore((s) => s.explodedAmount);
  const regionActivity = useLiveStore((s) => s.regionActivity);
  const selectedRegionId = useLiveStore((s) => s.selectedRegionId);
  const hoveredRegionId = useLiveStore((s) => s.hoveredRegionId);

  const callouts = useMemo(() => {
    if (!showLabels) return [];

    const chosen = new Map<string, { intensity: number; priority: "selected" | "hovered" | "active" }>();

    if (selectedRegionId && visibleRegions.has(selectedRegionId) && REGION_CENTERS[selectedRegionId]) {
      chosen.set(selectedRegionId, {
        intensity: Math.max(regionActivity.get(selectedRegionId)?.intensity ?? 0, 0.85),
        priority: "selected",
      });
    }

    if (
      hoveredRegionId &&
      hoveredRegionId !== selectedRegionId &&
      visibleRegions.has(hoveredRegionId) &&
      REGION_CENTERS[hoveredRegionId]
    ) {
      chosen.set(hoveredRegionId, {
        intensity: Math.max(regionActivity.get(hoveredRegionId)?.intensity ?? 0, 0.7),
        priority: "hovered",
      });
    }

    // Add top actively firing regions up to MAX_LABELS
    const activeEntries = Array.from(regionActivity.entries())
      .filter(([id, a]) => a.intensity > ACTIVITY_THRESHOLD && visibleRegions.has(id) && REGION_CENTERS[id] && !chosen.has(id))
      .sort((a, b) => b[1].intensity - a[1].intensity);

    for (const [id, a] of activeEntries) {
      if (chosen.size >= MAX_LABELS) break;
      chosen.set(id, { intensity: a.intensity, priority: "active" });
    }

    return Array.from(chosen.entries()).map(([id, meta]) => {
      const base = TRUE_MESH_CENTERS[id] ?? REGION_CENTERS[id];
      const ex = getExplosionOffset(id);
      const pos = new THREE.Vector3(
        base[0] + ex[0] * explodedAmount,
        base[1] + ex[1] * explodedAmount,
        base[2] + ex[2] * explodedAmount
      );
      const outward = pos.clone().sub(new THREE.Vector3(...TRUE_BRAIN_CENTER));
      if (outward.lengthSq() < 0.05) outward.set(0.4, 0.9, 0.3);
      outward.normalize();
      const labelPos = pos.clone().add(outward.multiplyScalar(LEADER_OFFSET));
      const reg = BRAIN_MODEL_REGISTRY.find((r) => r.id === id);

      return {
        id,
        name: reg?.name ?? id,
        color: reg?.color ?? "#00d4eb",
        intensity: regionActivity.get(id)?.intensity ?? 0,
        priority: meta.priority,
        pos: [pos.x, pos.y, pos.z] as [number, number, number],
        labelPos: [labelPos.x, labelPos.y, labelPos.z] as [number, number, number],
      };
    });
  }, [showLabels, explodedAmount, regionActivity, selectedRegionId, hoveredRegionId, visibleRegions]);

  if (!showLabels || callouts.length === 0) return null;

  return (
    <group>
      {callouts.map((region) => {
        const isFocus = region.priority === "selected" || region.priority === "hovered";
        return (
          <group key={region.id}>
            <Line
              points={[region.pos, region.labelPos]}
              color={region.color}
              lineWidth={isFocus ? 1.2 : 0.7}
              transparent
              opacity={isFocus ? 0.75 : Math.min(region.intensity * 0.65, 0.5)}
            />
            <mesh position={region.pos}>
              <sphereGeometry args={[isFocus ? 0.14 : 0.09, 10, 10]} />
              <meshBasicMaterial color={region.color} transparent opacity={isFocus ? 0.95 : 0.75} />
            </mesh>
            <Html
              position={region.labelPos}
              center
              distanceFactor={26}
              style={{ pointerEvents: "none" }}
            >
              <div
                className="whitespace-nowrap select-none flex items-center gap-1.5 rounded px-2 py-0.5 transition-all"
                style={{
                  background: isFocus ? "rgba(4, 10, 18, 0.88)" : "rgba(4, 8, 14, 0.72)",
                  backdropFilter: "blur(8px)",
                  border: `1px solid ${region.color}${isFocus ? "70" : "40"}`,
                  boxShadow: isFocus ? `0 0 14px ${region.color}30` : "none",
                  fontSize: isFocus ? 10 : 9,
                  fontFamily: "var(--font-mono), monospace",
                  color: isFocus ? "#f8fafc" : region.color,
                  letterSpacing: "0.06em",
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: region.color,
                    boxShadow: `0 0 6px ${region.color}`,
                  }}
                />
                <span className="uppercase font-medium">{region.name}</span>
                {region.intensity > 0.04 && (
                  <span
                    className="tabular-nums pl-1"
                    style={{
                      color: `${region.color}`,
                      borderLeft: "1px solid rgba(255,255,255,0.12)",
                      fontSize: 8.5,
                    }}
                  >
                    {Math.round(region.intensity * 100)}%
                  </span>
                )}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
