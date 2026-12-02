"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useLiveStore } from "@/lib/live-store";
import { useViewportStore, HUD_THEME_PRESETS } from "@/lib/viewport-store";

const BRAIN_ORIGIN: [number, number, number] = [0, 8.4, 0];
const DUST_COUNT = 220;

export default function NeuralAura() {
  const showAura = useViewportStore((s) => s.showAura);
  const themePreset = useViewportStore((s) => s.themePreset);

  const outerRingRef = useRef<THREE.LineLoop>(null);
  const innerRingRef = useRef<THREE.LineLoop>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const dustRef = useRef<THREE.Points>(null);

  const pulsePhaseRef = useRef(1);
  const lastPulseValRef = useRef(0);

  // Calibrated orbital ring geometries
  const { outerRingGeo, innerRingGeo, tickGeo } = useMemo(() => {
    const buildCircle = (radius: number, segs: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
      }
      return new THREE.BufferGeometry().setFromPoints(pts);
    };

    // Degree tick marks around outer orbital plane
    const tickPositions: number[] = [];
    const tickCount = 72;
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      const major = i % 6 === 0;
      const r0 = major ? 11.4 : 11.75;
      const r1 = 12.1;
      tickPositions.push(
        Math.cos(a) * r0, 0, Math.sin(a) * r0,
        Math.cos(a) * r1, 0, Math.sin(a) * r1
      );
    }
    const tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute("position", new THREE.Float32BufferAttribute(tickPositions, 3));

    return {
      outerRingGeo: buildCircle(11.3, 128),
      innerRingGeo: buildCircle(9.6, 96),
      tickGeo: tGeo,
    };
  }, []);

  // Ambient deep-space neural dust
  const dustGeo = useMemo(() => {
    const positions = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i++) {
      const r = 13 + Math.random() * 24;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.72 + BRAIN_ORIGIN[1];
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  const ringColor = useMemo(() => {
    const p = HUD_THEME_PRESETS[themePreset];
    return new THREE.Color(p.r / 255, p.g / 255, p.b / 255);
  }, [themePreset]);

  const outerMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const innerMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const tickMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const pulseMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const dustMat = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: ringColor,
        size: 0.085,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useFrame(({ clock }, delta) => {
    if (!showAura) return;
    const t = clock.getElapsedTime();
    const { thoughtLoopPulse, emotionalState, eventsPerSecond } = useLiveStore.getState();

    // Smoothly adapt ring color to theme or emotional valence
    let targetColor = ringColor;
    if (themePreset === "reactive" && emotionalState) {
      const v = emotionalState.valence;
      targetColor = new THREE.Color(
        v < 0 ? 0.95 : 0.2,
        v > 0.2 ? 0.85 : 0.55,
        v > 0 ? 0.95 : 0.65
      );
    }
    outerMat.color.lerp(targetColor, 0.04);
    innerMat.color.lerp(targetColor, 0.04);
    tickMat.color.lerp(targetColor, 0.04);
    pulseMat.color.lerp(targetColor, 0.04);
    dustMat.color.lerp(targetColor, 0.04);

    // Subtle rotation of telemetry rings
    if (outerRingRef.current) {
      outerRingRef.current.rotation.y = t * 0.035;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.y = -t * 0.06;
      innerRingRef.current.rotation.x = Math.sin(t * 0.25) * 0.08 + 0.16;
    }
    if (dustRef.current) {
      dustRef.current.rotation.y = t * 0.012;
    }

    // Detect rising thoughtLoopPulse to launch an expanding consciousness ripple
    if (thoughtLoopPulse > 0.7 && lastPulseValRef.current <= 0.7) {
      pulsePhaseRef.current = 0;
    }
    lastPulseValRef.current = thoughtLoopPulse;

    if (pulseRingRef.current) {
      if (pulsePhaseRef.current < 1) {
        pulsePhaseRef.current = Math.min(1, pulsePhaseRef.current + delta * 0.55);
        const p = pulsePhaseRef.current;
        const scale = 0.65 + p * 1.15;
        pulseRingRef.current.scale.set(scale, scale, 1);
        pulseMat.opacity = Math.sin(p * Math.PI) * 0.36;
      } else {
        // Gentle idle breathing ring proportional to neural event activity
        const breathe = 0.96 + Math.sin(t * 1.4) * 0.04;
        pulseRingRef.current.scale.set(breathe, breathe, 1);
        pulseMat.opacity = 0.04 + Math.min(eventsPerSecond * 0.01, 0.12);
      }
    }
  });

  if (!showAura) return null;

  return (
    <group>
      {/* Calibrated equatorial telemetry ring plane */}
      <group position={[0, 1.8, 0]}>
        <lineLoop ref={outerRingRef} geometry={outerRingGeo} material={outerMat} />
        <lineSegments geometry={tickGeo} material={tickMat} />
      </group>

      {/* Tilted inner orbital halo */}
      <group position={BRAIN_ORIGIN} rotation={[0.18, 0, -0.1]}>
        <lineLoop ref={innerRingRef} geometry={innerRingGeo} material={innerMat} />
      </group>

      {/* Expanding thought-loop consciousness wave */}
      <mesh
        ref={pulseRingRef}
        position={[0, 1.8, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={pulseMat}
      >
        <ringGeometry args={[8.5, 8.9, 96]} />
      </mesh>

      {/* Subtle ambient depth particles */}
      <points ref={dustRef} geometry={dustGeo} material={dustMat} frustumCulled={false} />
    </group>
  );
}
