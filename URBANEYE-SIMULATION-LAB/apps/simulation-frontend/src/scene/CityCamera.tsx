import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useUrbanStore, type CameraPreset } from "../store/useUrbanStore";

const CAMERA_PRESETS: Record<
  CameraPreset,
  { position: [number, number, number]; target: [number, number, number] }
> = {
  perspective: { position: [225, 150, 225], target: [0, 6, 0] },
  aerial: { position: [0, 480, 0.01], target: [0, 0, 0] },
  street: { position: [-72, 9, 24], target: [25, 8, -25] },
  usthb: { position: [-435, 225, 1285], target: [-735, 10, 800] },
};

export function CityCamera() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const cameraPreset = useUrbanStore((state) => state.cameraPreset);
  const demoCameraTarget = useUrbanStore((state) => state.demoCameraTarget);

  const animActiveRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(225, 150, 225));
  const desiredTargetRef = useRef(new THREE.Vector3(0, 6, 0));

  useEffect(() => {
    const preset = demoCameraTarget ?? CAMERA_PRESETS[cameraPreset];
    desiredPosRef.current.set(...preset.position);
    desiredTargetRef.current.set(...preset.target);
    animActiveRef.current = true;
  }, [cameraPreset, demoCameraTarget]);

  useFrame((_, delta) => {
    if (!animActiveRef.current) return;
    const step = 1 - Math.exp(-6.5 * Math.min(delta, 0.08));
    camera.position.lerp(desiredPosRef.current, step);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTargetRef.current, step);
      controlsRef.current.update();
    } else {
      camera.lookAt(desiredTargetRef.current);
    }

    const posDist = camera.position.distanceTo(desiredPosRef.current);
    const tgtDist = controlsRef.current
      ? controlsRef.current.target.distanceTo(desiredTargetRef.current)
      : 0;
    if (posDist < 0.25 && tgtDist < 0.25) {
      camera.position.copy(desiredPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTargetRef.current);
        controlsRef.current.update();
      }
      animActiveRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={10}
      maxDistance={2400}
      maxPolarAngle={Math.PI / 2 - 0.04}
      onStart={() => {
        animActiveRef.current = false;
      }}
    />
  );
}
