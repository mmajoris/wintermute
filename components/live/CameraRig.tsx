"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { useViewportStore, CAMERA_PRESETS } from "@/lib/viewport-store";

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

export default function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, gl } = useThree();

  const cameraTransitionId = useViewportStore((s) => s.cameraTransitionId);
  const cameraFocusPosition = useViewportStore((s) => s.cameraFocusPosition);
  const cameraFocusTarget = useViewportStore((s) => s.cameraFocusTarget);

  const isTransitioning = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.position));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));

  // Cancel smooth transition immediately when the user grabs or zooms the canvas
  useEffect(() => {
    const dom = gl.domElement;
    const cancel = () => {
      isTransitioning.current = false;
    };
    dom.addEventListener("pointerdown", cancel, { passive: true });
    dom.addEventListener("wheel", cancel, { passive: true });
    return () => {
      dom.removeEventListener("pointerdown", cancel);
      dom.removeEventListener("wheel", cancel);
    };
  }, [gl]);

  // Kick off smooth glide whenever a preset or region focus is triggered
  useEffect(() => {
    if (cameraTransitionId === 0) return;
    if (cameraFocusPosition && cameraFocusTarget) {
      desiredPos.current.set(...cameraFocusPosition);
      desiredTarget.current.set(...cameraFocusTarget);
      isTransitioning.current = true;
    }
  }, [cameraTransitionId, cameraFocusPosition, cameraFocusTarget]);

  useFrame((_, delta) => {
    if (!isTransitioning.current || !controlsRef.current) return;

    const alpha = 1 - Math.exp(-delta * 5.2);
    _targetPos.copy(desiredPos.current);
    _targetLook.copy(desiredTarget.current);

    camera.position.lerp(_targetPos, alpha);
    controlsRef.current.target.lerp(_targetLook, alpha);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(_targetPos) < 0.08 &&
      controlsRef.current.target.distanceTo(_targetLook) < 0.08
    ) {
      isTransitioning.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.055}
      minDistance={10}
      maxDistance={58}
      enablePan
      target={CAMERA_PRESETS.overview.target}
      rotateSpeed={0.55}
    />
  );
}
