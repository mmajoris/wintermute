"use client";

import {
  useRef,
  useState,
  useEffect,
  useMemo,
  createContext,
  useContext,
} from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Html } from "@react-three/drei";
import { useLiveStore } from "@/lib/live-store";
import { useViewportStore } from "@/lib/viewport-store";
import {
  parseBrainModel,
  BRAIN_MODEL_REGISTRY,
  type BrainModelEntry,
} from "@/lib/brain-model-loader";
import { NEURAL_MATERIAL_DEFAULTS } from "./shaders/NeuralBrainMaterial";
import "./shaders/NeuralBrainMaterial";

const geometryCache = new Map<string, THREE.BufferGeometry>();
const loadingSet = new Set<string>();

function useBrainGeometry(file: string): THREE.BufferGeometry | null {
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(
    geometryCache.get(file) ?? null
  );

  useEffect(() => {
    if (geometryCache.has(file)) {
      setGeometry(geometryCache.get(file)!);
      return;
    }
    if (loadingSet.has(file)) return;
    loadingSet.add(file);

    fetch(`/api/models/brain/${file}`)
      .then((r) => r.json())
      .then((json) => {
        const geo = parseBrainModel(json);
        geometryCache.set(file, geo);
        setGeometry(geo);
      })
      .catch(() => loadingSet.delete(file));
  }, [file]);

  return geometry;
}

interface NeuralBrainViewState {
  visibleIds: Set<string>;
}

const NeuralBrainViewContext = createContext<NeuralBrainViewState>({
  visibleIds: new Set(BRAIN_MODEL_REGISTRY.map((e) => e.id)),
});

export function NeuralBrainViewProvider({
  visibleIds,
  children,
}: {
  visibleIds: Set<string>;
  children: React.ReactNode;
}) {
  return (
    <NeuralBrainViewContext.Provider value={{ visibleIds }}>
      {children}
    </NeuralBrainViewContext.Provider>
  );
}

// Depth classification for transparency & exploded separation
const OUTER_IDS = new Set([
  "left-hemisphere", "right-hemisphere", "cerebellum", "corpus-callosum",
]);
const CORTEX_SHELL_IDS = new Set(["left-hemisphere", "right-hemisphere"]);
const MID_IDS = new Set([
  "midbrain", "pons", "medulla", "thalamus", "auditory-cortex",
]);

function getLayerDepth(id: string): number {
  if (OUTER_IDS.has(id)) return 0.0;
  if (MID_IDS.has(id)) return 0.5;
  return 1.0;
}

/**
 * Computes an anatomically meaningful explosion offset vector so sliding
 * Exploded Anatomy smoothly parts the hemispheres, drops the brainstem,
 * pulls back the cerebellum, and reveals every deep limbic & basal structure.
 */
export function getExplosionOffset(id: string, geometry?: THREE.BufferGeometry | null): [number, number, number] {
  if (id === "left-hemisphere") return [-5.2, 1.8, 0.3];
  if (id === "right-hemisphere") return [5.2, 1.8, 0.3];
  if (id === "cerebellum") return [0, -2.4, -4.2];
  if (id === "corpus-callosum") return [0, 2.8, 0];
  if (id === "midbrain") return [0, -2.0, -0.6];
  if (id === "pons") return [0, -3.4, -0.9];
  if (id === "medulla") return [0, -4.8, -1.2];
  if (id === "thalamus") return [0, 0.6, 0];
  if (id === "ventricles") return [0, 1.5, -0.8];

  if (geometry) {
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const center = new THREE.Vector3();
    geometry.boundingBox!.getCenter(center);
    const radial = center.sub(new THREE.Vector3(0, 8.2, 0));
    if (radial.lengthSq() > 0.01) {
      radial.normalize().multiplyScalar(2.4);
      return [radial.x, radial.y, radial.z];
    }
  }
  return [0, 0, 0];
}

function NeuralBrainRegionMesh({ entry }: { entry: BrainModelEntry }) {
  const geometry = useBrainGeometry(entry.file);
  const groupRef = useRef<THREE.Group>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const wireMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const hoveredRef = useRef(false);

  const selectedRegionId = useLiveStore((s) => s.selectedRegionId);
  const selectRegion = useLiveStore((s) => s.selectRegion);
  const hoverRegion = useLiveStore((s) => s.hoverRegion);
  const renderMode = useViewportStore((s) => s.renderMode);

  const isSelected = selectedRegionId === entry.id;
  const isDeepSelected = selectedRegionId !== null && !CORTEX_SHELL_IDS.has(selectedRegionId);
  const isCortexShell = CORTEX_SHELL_IDS.has(entry.id);
  const layerDepth = getLayerDepth(entry.id);

  // Per-category: color, noise scale, and biologically-inspired texture type
  const regionStyle = useMemo(() => {
    const id = entry.id;
    const cat = entry.category;

    if (id === "corpus-callosum") {
      return { outer: new THREE.Color(0x4466bb), inner: new THREE.Color(0x55ccff), accent: new THREE.Color(0x6677cc), noiseScale: 0.8, textureType: 4 };
    }
    if (id === "ventricles") {
      return { outer: new THREE.Color(0x3355bb), inner: new THREE.Color(0x33bbff), accent: new THREE.Color(0x5577cc), noiseScale: 0.5, textureType: 6 };
    }
    if (["caudate-nucleus", "putamen", "globus-pallidus", "nucleus-accumbens", "subthalamic-nucleus"].includes(id)) {
      return { outer: new THREE.Color(0x8844bb), inner: new THREE.Color(0xd088ff), accent: new THREE.Color(0xaa55cc), noiseScale: 1.0, textureType: 3 };
    }

    switch (cat) {
      case "cerebrum":
        return { outer: new THREE.Color(0x5544aa), inner: new THREE.Color(0x22bbff), accent: new THREE.Color(0x7744bb), noiseScale: 0.7, textureType: 0 };
      case "cerebellum":
        return { outer: new THREE.Color(0x4455bb), inner: new THREE.Color(0x22ccff), accent: new THREE.Color(0x6655cc), noiseScale: 0.6, textureType: 1 };
      case "brainstem":
        return { outer: new THREE.Color(0x7744aa), inner: new THREE.Color(0x44bbee), accent: new THREE.Color(0xbb44aa), noiseScale: 0.8, textureType: 2 };
      case "limbic":
        return { outer: new THREE.Color(0x5555cc), inner: new THREE.Color(0x33ddee), accent: new THREE.Color(0x9955bb), noiseScale: 0.9, textureType: 3 };
      case "endocrine":
        return { outer: new THREE.Color(0x4466aa), inner: new THREE.Color(0x44ddcc), accent: new THREE.Color(0x6688bb), noiseScale: 1.0, textureType: 3 };
      case "peripheral":
        return { outer: new THREE.Color(0x2277aa), inner: new THREE.Color(0x22eebb), accent: new THREE.Color(0x33aa88), noiseScale: 0.8, textureType: 5 };
      default:
        return { outer: new THREE.Color(0x5544aa), inner: new THREE.Color(0x22bbff), accent: new THREE.Color(0x7744bb), noiseScale: 0.8, textureType: 0 };
    }
  }, [entry.id, entry.category]);

  const explosionOffset = useMemo(
    () => getExplosionOffset(entry.id, geometry),
    [entry.id, geometry]
  );

  // Hemispheres get asymmetric baselines for visual separation
  const isLeftHemi = entry.id === "left-hemisphere";
  const isRightHemi = entry.id === "right-hemisphere";

  let baseFresnelAmount: number, baseBrightness: number, baseOpacity: number;
  if (isLeftHemi) {
    baseFresnelAmount = 0.58;
    baseBrightness = 0.28;
    baseOpacity = 0.22;
  } else if (isRightHemi) {
    baseFresnelAmount = 0.68;
    baseBrightness = 0.52;
    baseOpacity = 0.42;
  } else if (layerDepth === 0) {
    baseFresnelAmount = 0.6;
    baseBrightness = 0.46;
    baseOpacity = 0.38;
  } else if (layerDepth === 0.5) {
    baseFresnelAmount = 0.52;
    baseBrightness = 0.45;
    baseOpacity = 0.52;
  } else {
    baseFresnelAmount = 0.48;
    baseBrightness = 0.54;
    baseOpacity = 0.58;
  }

  useFrame(({ clock }, delta) => {
    const hovered = hoveredRef.current;
    const liveState = useLiveStore.getState();
    const vpState = useViewportStore.getState();

    // Smooth exploded anatomy offset
    if (groupRef.current) {
      const ex = vpState.explodedAmount;
      const lerpAlpha = 1 - Math.exp(-delta * 7);
      groupRef.current.position.x = THREE.MathUtils.lerp(
        groupRef.current.position.x,
        explosionOffset[0] * ex,
        lerpAlpha
      );
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        explosionOffset[1] * ex,
        lerpAlpha
      );
      groupRef.current.position.z = THREE.MathUtils.lerp(
        groupRef.current.position.z,
        explosionOffset[2] * ex,
        lerpAlpha
      );
    }

    // Compute live region intensity & spreading activation directly inside useFrame
    const baseActivity = liveState.regionActivity.get(entry.id)?.intensity ?? 0;
    const now = Date.now();
    let spreadBoost = 0;
    for (const spread of liveState.spreadingActivations) {
      const elapsed = now - spread.startedAt;
      for (const node of spread.nodes) {
        if (node.regionId === entry.id && elapsed >= node.delay && elapsed < node.delay + 1500) {
          const progress = (elapsed - node.delay) / 1500;
          const wave = Math.sin(progress * Math.PI) * node.intensity;
          if (wave > spreadBoost) spreadBoost = wave;
        }
      }
    }
    const activityIntensity = Math.min(1, baseActivity + spreadBoost);

    // Adjust target visual parameters based on renderMode, selection, and activity
    let targetBrightness = baseBrightness;
    let targetOpacity = baseOpacity;
    let targetFresnel = baseFresnelAmount;

    if (vpState.renderMode === "xray") {
      if (isCortexShell) {
        targetOpacity *= 0.22;
        targetBrightness *= 0.45;
      } else {
        targetBrightness *= 1.45;
        targetOpacity = Math.min(targetOpacity * 1.35, 0.95);
      }
    } else if (vpState.renderMode === "flux") {
      targetBrightness *= 1.35;
      targetFresnel = Math.min(targetFresnel + 0.14, 0.95);
    }

    // Apply user cortex opacity slider & auto-ghost cortex when inspecting deep structures
    if (isCortexShell) {
      targetOpacity *= vpState.cortexOpacity;
      if (isDeepSelected && !isSelected) {
        targetOpacity *= 0.35;
        targetBrightness *= 0.55;
      }
    }

    if (hovered) {
      targetBrightness += 0.35;
      targetOpacity = Math.min(targetOpacity + 0.2, 1.0);
      targetFresnel = Math.min(targetFresnel + 0.12, 0.95);
    }
    if (isSelected) {
      targetBrightness += 0.55;
      targetOpacity = Math.min(targetOpacity + 0.28, 1.0);
      targetFresnel = Math.min(targetFresnel + 0.18, 0.96);
    }
    if (activityIntensity > 0) {
      const gain = vpState.renderMode === "flux" ? 1.8 : 1.3;
      targetBrightness += activityIntensity * gain;
      targetOpacity = Math.min(targetOpacity + activityIntensity * 0.45, 1.0);
      targetFresnel = Math.min(targetFresnel + activityIntensity * 0.22, 0.96);
    }

    if (matRef.current) {
      const u = matRef.current.uniforms;
      u.time.value = clock.getElapsedTime();
      u.hologramBrightness.value = THREE.MathUtils.lerp(u.hologramBrightness.value, targetBrightness, 0.12);
      u.hologramOpacity.value = THREE.MathUtils.lerp(u.hologramOpacity.value, targetOpacity, 0.12);
      u.fresnelAmount.value = THREE.MathUtils.lerp(u.fresnelAmount.value, targetFresnel, 0.12);
      u.noiseScale.value = regionStyle.noiseScale;
      u.textureType.value = regionStyle.textureType;
      u.outerColor.value.copy(regionStyle.outer);
      u.innerColor.value.copy(regionStyle.inner);
      u.accentColor.value.copy(regionStyle.accent);
      u.layerDepth.value = layerDepth;
    }

    if (wireMatRef.current) {
      const baseWire = vpState.renderMode === "wireframe" ? (isCortexShell ? 0.14 : 0.24) : 0.06;
      const wireTarget = Math.min(
        0.75,
        baseWire + activityIntensity * 0.35 + (isSelected ? 0.28 : hovered ? 0.15 : 0)
      );
      wireMatRef.current.opacity = THREE.MathUtils.lerp(wireMatRef.current.opacity, wireTarget, 0.14);
    }
  });

  if (!geometry) return null;

  const showShader = renderMode !== "wireframe";
  const showWireframe = renderMode === "wireframe" || renderMode === "xray";

  return (
    <group ref={groupRef}>
      {/* Invisible interaction mesh for reliable hover/click picking */}
      <mesh
        geometry={geometry}
        visible={false}
        onClick={(e) => {
          e.stopPropagation();
          selectRegion(isSelected ? null : entry.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          hoveredRef.current = true;
          hoverRegion(entry.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          hoveredRef.current = false;
          hoverRegion(null);
          document.body.style.cursor = "";
        }}
      >
        <meshBasicMaterial transparent opacity={0} side={THREE.DoubleSide} />
      </mesh>

      {/* Volumetric Fresnel neural surface */}
      {showShader && (
        <mesh geometry={geometry}>
          <neuralBrainShaderMaterial
            ref={matRef}
            fresnelAmount={baseFresnelAmount}
            fresnelOpacity={1.0}
            outerColor={regionStyle.outer}
            innerColor={regionStyle.inner}
            accentColor={regionStyle.accent}
            hologramBrightness={baseBrightness}
            hologramOpacity={baseOpacity}
            noiseScale={regionStyle.noiseScale}
            textureType={regionStyle.textureType}
            layerDepth={layerDepth}
            {...NEURAL_MATERIAL_DEFAULTS}
          />
        </mesh>
      )}

      {/* Holographic wireframe overlay (X-Ray / Wireframe modes) */}
      {showWireframe && (
        <mesh geometry={geometry}>
          <meshBasicMaterial
            ref={wireMatRef}
            color={regionStyle.inner}
            wireframe
            transparent
            opacity={renderMode === "wireframe" ? 0.18 : 0.05}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      )}
    </group>
  );
}

function LoadingProgress({
  loaded,
  total,
}: {
  loaded: number;
  total: number;
}) {
  if (loaded >= total || total === 0) return null;
  const pct = Math.round((loaded / total) * 100);
  return (
    <Html center position={[0, 10, 0]}>
      <div
        className="px-5 py-3 text-xs whitespace-nowrap rounded-lg backdrop-blur-xl flex flex-col items-center gap-2"
        style={{
          background: "rgba(4, 8, 14, 0.82)",
          border: "1px solid rgba(0, 212, 235, 0.22)",
          boxShadow: "0 0 30px rgba(0, 212, 235, 0.12)",
        }}
      >
        <div className="flex items-center gap-2.5 text-cyan-300 font-mono text-[11px] tracking-wider">
          <div className="w-3.5 h-3.5 border-[1.5px] border-cyan-400/25 border-t-cyan-400 rounded-full animate-spin" />
          <span>RECONSTRUCTING CORTICAL MESH</span>
          <span className="text-cyan-400/70 tabular-nums">{pct}%</span>
        </div>
        <div className="w-44 h-1 rounded-full overflow-hidden bg-white/5">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 to-indigo-400 transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </Html>
  );
}

export default function NeuralBrain3DViewer() {
  const { visibleIds } = useContext(NeuralBrainViewContext);
  const [loadedCount, setLoadedCount] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setLoadedCount(geometryCache.size), 200);
    return () => clearInterval(interval);
  }, []);

  const visibleEntries = useMemo(
    () => BRAIN_MODEL_REGISTRY.filter((e) => visibleIds.has(e.id)),
    [visibleIds]
  );

  return (
    <group>
      <LoadingProgress loaded={loadedCount} total={visibleEntries.length} />
      {visibleEntries.map((entry) => (
        <NeuralBrainRegionMesh key={entry.id} entry={entry} />
      ))}
    </group>
  );
}
