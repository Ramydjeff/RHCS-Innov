import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { DetectionBoundingBox } from "../../assets/DetectionBoundingBox";
import { useUrbanStore } from "../../store/useUrbanStore";

export default function DetectionsSensorsLayer() {
  const detections = useUrbanStore((state) => state.detections);
  const sensors = useUrbanStore((state) => state.sensors);
  const focusedProblemId = useUrbanStore((state) => state.focusedProblemId);
  const sceneCompareMode = useUrbanStore((state) => state.sceneCompareMode);
  const splitRatio = useUrbanStore((state) => state.splitRatio);
  const showDetectionsLayer = useUrbanStore((state) => state.showDetectionsLayer);
  const showSensorsLayer = useUrbanStore((state) => state.showSensorsLayer);
  const selectedDetectionId = useUrbanStore((state) => state.selectedDetectionId);
  const selectDetection = useUrbanStore((state) => state.selectDetection);

  const leftPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), []);
  const vBottom = useMemo(() => new THREE.Vector3(), []);
  const vTop = useMemo(() => new THREE.Vector3(), []);
  const vFar = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera }) => {
    if (sceneCompareMode === "split") {
      const ndcX = splitRatio * 2 - 1;
      vBottom.set(ndcX, -1, 0.25).unproject(camera);
      vTop.set(ndcX, 1, 0.25).unproject(camera);
      vFar.set(ndcX, 0, 0.85).unproject(camera);
      leftPlane.setFromCoplanarPoints(vBottom, vTop, vFar);
    }
  });

  const realityClip = sceneCompareMode === "split" ? [leftPlane] : undefined;

  // Hide red anomaly detection clutter in pure Optimized view (problems solved)
  const visibleDetections =
    sceneCompareMode === "optimized"
      ? []
      : focusedProblemId
        ? detections.filter(
            (d) => d.problemId === focusedProblemId || d.id.startsWith("DET-CIT-")
          )
        : detections;

  return (
    <group>
      {/* AI CV Detections from Bab Ezzouar photos (clipped strictly to Reality side) */}
      {showDetectionsLayer &&
        visibleDetections.map((det) => {
          const isSelected = selectedDetectionId === det.id;
          const color = det.severity === "critical" ? "#910029" : "#f59e0b";
          return (
            <group
              key={det.id}
              position={[det.x, 0.4, det.z]}
              onClick={(e) => {
                e.stopPropagation();
                selectDetection(det.id);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                document.body.style.cursor = "auto";
              }}
            >
              {/* Floating diamond detection marker raised cleanly above traffic */}
              <mesh position={[0, 6.2, 0]}>
                <octahedronGeometry args={[1.05, 0]} />
                <meshStandardMaterial
                  color={color}
                  emissive={color}
                  emissiveIntensity={isSelected ? 1.8 : 0.9}
                  clippingPlanes={realityClip}
                />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
                <ringGeometry args={[1.4, 1.9, 16]} />
                <meshBasicMaterial
                  color={color}
                  transparent
                  opacity={0.65}
                  clippingPlanes={realityClip}
                />
              </mesh>
              {isSelected && (
                <DetectionBoundingBox
                  width={4.2}
                  height={6.5}
                  depth={4.2}
                  color={color}
                  label={`${det.id} · ${Math.round(det.confidence * 100)}%`}
                  isSelected
                />
              )}
            </group>
          );
        })}

      {/* Simulated IoT Sensors & Cameras (Dubai/China-ready future integration layer) */}
      {showSensorsLayer &&
        sensors.map((sensor) => {
          const color =
            sensor.status === "critical"
              ? "#910029"
              : sensor.status === "warning"
                ? "#f59e0b"
                : "#38bdf8";
          return (
            <group
              key={sensor.id}
              position={[sensor.position[0], 0.2, sensor.position[2]]}
            >
              <mesh position={[0, 5.2, 0]}>
                <cylinderGeometry args={[0.18, 0.24, 10.4, 8]} />
                <meshStandardMaterial color="#393f4b" metalness={0.6} />
              </mesh>
              <mesh position={[0, 10.6, 0]}>
                <sphereGeometry args={[0.75, 10, 10]} />
                <meshStandardMaterial
                  color={color}
                  emissive={color}
                  emissiveIntensity={1.2}
                />
              </mesh>
              {/* Sensor FOV cone */}
              <mesh position={[0, 4.5, 0]}>
                <coneGeometry
                  args={[
                    Math.max(4, sensor.fovDeg * 0.08),
                    9,
                    12,
                    1,
                    true,
                  ]}
                />
                <meshBasicMaterial
                  color={color}
                  transparent
                  opacity={0.14}
                  wireframe
                />
              </mesh>
            </group>
          );
        })}
    </group>
  );
}
