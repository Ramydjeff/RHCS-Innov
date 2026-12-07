import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { DetectionBoundingBox } from "../../assets/DetectionBoundingBox";
import { useUrbanStore } from "../../store/useUrbanStore";
import {
  DetailedBadBins3D,
  DetailedCar3D,
  DetailedPerson3D,
  DetailedRecyclingShelter3D,
  DetailedSchool3D,
  DetailedSpeedbump3D,
  DetailedTree3D,
} from "../prefabs/Madina3DPrefabs";

/**
 * Renders verified georeferenced urban problems directly on the complete 3D map
 * (without vehicles, pedestrians, or unverified simulation clutter).
 * Supports Reality, Split Compare, and Optimized views as well as click-to-inspect.
 */
export default function CompareStatesLayer() {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const problems = useUrbanStore((state) => state.problems);
  const selectedProblemId = useUrbanStore((state) => state.selectedProblemId);
  const selectProblem = useUrbanStore((state) => state.selectProblem);
  const showTelemetryTags = useUrbanStore((state) => state.showTelemetryTags);
  const sceneCompareMode = useUrbanStore((state) => state.sceneCompareMode);
  const splitRatio = useUrbanStore((state) => state.splitRatio);
  const activeMiniProjectId = useUrbanStore((state) => state.activeMiniProjectId);
  const selectMiniProject = useUrbanStore((state) => state.selectMiniProject);

  const leftPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), []);
  const rightPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), []);

  const arrowGroupRef = useRef<THREE.Group>(null);
  const vBottom = useMemo(() => new THREE.Vector3(), []);
  const vTop = useMemo(() => new THREE.Vector3(), []);
  const vFar = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, clock }) => {
    if (sceneCompareMode === "split") {
      const ndcX = splitRatio * 2 - 1;
      vBottom.set(ndcX, -1, 0.25).unproject(camera);
      vTop.set(ndcX, 1, 0.25).unproject(camera);
      vFar.set(ndcX, 0, 0.85).unproject(camera);
      leftPlane.setFromCoplanarPoints(vBottom, vTop, vFar);
      rightPlane.copy(leftPlane).negate();
    }

    if (arrowGroupRef.current) {
      arrowGroupRef.current.position.y = 1.65 + Math.sin(clock.getElapsedTime() * 3) * 0.4;
    }
  });

  const showReality = sceneCompareMode === "reality" || sceneCompareMode === "split";
  const showOptimized = sceneCompareMode === "optimized" || sceneCompareMode === "split";

  const realityClip = sceneCompareMode === "split" ? [leftPlane] : undefined;
  const optimizedClip = sceneCompareMode === "split" ? [rightPlane] : undefined;

  const relocations = useMemo(
    () => problems.filter((p) => p.relocateTo && !p.resolved),
    [problems]
  );

  return (
    <group>
      {/* VERIFIED GEOREFERENCED PROBLEM PINS & CLICK TARGETS */}
      {problems.map((prob) => {
        const [x, , z] = prob.position;
        const [w, h, d] = prob.dimensions;
        const isSelected = selectedProblemId === prob.id;
        const isHovered = hoveredId === prob.id;
        const pinColor = prob.resolved
          ? "#10b981"
          : prob.severity >= 0.85
            ? "#e11d48"
            : "#f59e0b";

        return (
          <group
            key={`pin-${prob.id}`}
            position={[x, 0.12, z]}
            onClick={(e) => {
              e.stopPropagation();
              selectProblem(prob.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredId(prob.id);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              setHoveredId(null);
              document.body.style.cursor = "auto";
            }}
          >
            {/* Georeferenced ground target ring */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
              <ringGeometry
                args={[isSelected ? 2.4 : 1.7, isSelected ? 3.2 : 2.3, 24]}
              />
              <meshBasicMaterial
                color={pinColor}
                transparent
                opacity={isSelected || isHovered ? 0.95 : 0.72}
              />
            </mesh>

            {/* Vertical beacon stem */}
            <mesh position={[0, 4.2, 0]}>
              <cylinderGeometry args={[0.1, 0.1, 8.2, 6]} />
              <meshStandardMaterial
                color={pinColor}
                emissive={pinColor}
                emissiveIntensity={0.45}
                transparent
                opacity={0.75}
              />
            </mesh>

            {/* Floating verified marker diamond */}
            <mesh position={[0, 8.8, 0]}>
              <octahedronGeometry args={[isSelected ? 1.5 : 1.15, 0]} />
              <meshStandardMaterial
                color={pinColor}
                emissive={pinColor}
                emissiveIntensity={isSelected || isHovered ? 1.8 : 1.0}
              />
            </mesh>

            {(isSelected || isHovered || showTelemetryTags) && (
              <DetectionBoundingBox
                width={Math.max(4.5, w)}
                height={Math.max(6.0, h + 3.2)}
                depth={Math.max(4.5, d)}
                color={pinColor}
                label={`${prob.id} · ${prob.resolved ? "RÉSOLU" : "VÉRIFIÉ"}`}
                isSelected={isSelected}
              />
            )}
          </group>
        );
      })}

      {/* REALITY STATE: Physical verified anomalies only (NO cars, NO people) */}
      {showReality && (
        <group>
          {problems.map((prob) => {
            if (prob.resolved && sceneCompareMode === "reality") return null;
            const [x, y, z] = prob.position;
            const [w, h, d] = prob.dimensions;

            if (prob.type === "pothole") {
              return (
                <group key={`real-${prob.id}`} position={[x, 0.05, z]}>
                  <mesh position={[0, 0.02, 0]}>
                    <cylinderGeometry args={[w * 0.56, w * 0.5, 0.05, 14]} />
                    <meshStandardMaterial
                      color="#7f1d1d"
                      roughness={0.95}
                      clippingPlanes={realityClip}
                    />
                  </mesh>
                  <mesh position={[0, 0.04, 0]}>
                    <cylinderGeometry args={[w * 0.4, w * 0.34, 0.06, 12]} />
                    <meshStandardMaterial
                      color="#0f172a"
                      roughness={0.98}
                      clippingPlanes={realityClip}
                    />
                  </mesh>
                  <mesh position={[w * 0.62, 0.38, 0]}>
                    <coneGeometry args={[0.32, 0.72, 10]} />
                    <meshStandardMaterial
                      color="#f97316"
                      clippingPlanes={realityClip}
                    />
                  </mesh>
                </group>
              );
            }

            if (prob.type === "broken_sidewalk") {
              const showShowcase = activeMiniProjectId === "ex5" && prob.id === "PROB-002";
              return (
                <group key={`real-${prob.id}`} position={[x, y, z]}>
                  <mesh position={[-1.4, 0.16, 0]} rotation={[0.04, 0.05, -0.08]}>
                    <boxGeometry args={[w * 0.45, h * 1.4, d]} />
                    <meshStandardMaterial
                      color="#b45309"
                      roughness={0.95}
                      clippingPlanes={realityClip}
                    />
                  </mesh>
                  <mesh position={[1.8, 0.12, 0.2]} rotation={[-0.05, -0.04, 0.06]}>
                    <boxGeometry args={[w * 0.42, h * 1.2, d * 0.9]} />
                    <meshStandardMaterial
                      color="#7f1d1d"
                      roughness={0.95}
                      clippingPlanes={realityClip}
                    />
                  </mesh>
                  {showShowcase && (
                    <DetailedPerson3D
                      position={[-5.4, 0.08, 0]}
                      shirtHex="#ef4444"
                      isWheelchair
                      clippingPlanes={realityClip}
                    />
                  )}
                </group>
              );
            }

            if (prob.type === "badly_placed_bin" || prob.type === "overflowing_bin") {
              return (
                <group key={`real-${prob.id}`} position={[x, y, z]}>
                  <DetailedBadBins3D position={[0, 0, 0]} clippingPlanes={realityClip} />
                </group>
              );
            }

            if (prob.type === "litter") {
              return (
                <group key={`real-${prob.id}`} position={[x, y, z]}>
                  {[-1.5, -0.4, 0.8, 1.6].map((lx, i) => (
                    <mesh key={i} position={[lx, 0.24, (i % 2) * 0.6 - 0.3]}>
                      <dodecahedronGeometry args={[0.38 + (i % 2) * 0.14, 0]} />
                      <meshStandardMaterial
                        color={i % 2 === 0 ? "#92400e" : "#78350f"}
                        roughness={0.95}
                        clippingPlanes={realityClip}
                      />
                    </mesh>
                  ))}
                </group>
              );
            }

            if (prob.type === "missing_green_buffer") {
              return (
                <mesh key={`real-${prob.id}`} position={[x, y + 0.04, z]}>
                  <boxGeometry args={[w, 0.08, d]} />
                  <meshStandardMaterial
                    color="#57534e"
                    roughness={0.95}
                    clippingPlanes={realityClip}
                  />
                </mesh>
              );
            }

            if (prob.type === "missing_school_crosswalk") {
              const showShowcase = activeMiniProjectId === "ex1" && prob.id === "PROB-009";
              return (
                <group key={`real-${prob.id}`} position={[x, y, z]}>
                  <DetailedSchool3D position={[0, 0, -14.2]} clippingPlanes={realityClip} />
                  <mesh position={[0, 0.04, 0]}>
                    <boxGeometry args={[w * 0.55, 0.03, d * 0.96]} />
                    <meshStandardMaterial
                      color="#7f1d1d"
                      roughness={0.95}
                      clippingPlanes={realityClip}
                    />
                  </mesh>
                  {showShowcase && (
                    <>
                      <DetailedCar3D
                        position={[-6.5, 0.05, 2.8]}
                        color="#f8fafc"
                        clippingPlanes={realityClip}
                      />
                      <DetailedCar3D
                        position={[7.2, 0.05, -2.6]}
                        color="#0284c7"
                        rotationY={Math.PI}
                        clippingPlanes={realityClip}
                      />
                      <DetailedPerson3D
                        position={[-1.2, 0.05, -6.5]}
                        shirtHex="#2563eb"
                        bagHex="#facc15"
                        isChild
                        clippingPlanes={realityClip}
                      />
                      <DetailedPerson3D
                        position={[0.4, 0.05, -6.4]}
                        shirtHex="#dc2626"
                        bagHex="#1e293b"
                        isChild
                        clippingPlanes={realityClip}
                      />
                    </>
                  )}
                </group>
              );
            }

            if (prob.type === "chaotic_speedbumps") {
              const bumps = [
                { ox: -12, ry: 0.09 },
                { ox: -3, ry: -0.08 },
                { ox: 6, ry: 0.07 },
                { ox: 14, ry: -0.06 },
              ];
              return (
                <group key={`real-${prob.id}`} position={[x, y, z]}>
                  {bumps.map((b, idx) => (
                    <DetailedSpeedbump3D
                      key={idx}
                      position={[b.ox, 0.03, 0]}
                      lengthZ={d - 1.6}
                      normed={false}
                      rotationY={b.ry}
                      clippingPlanes={realityClip}
                    />
                  ))}
                </group>
              );
            }

            return (
              <group key={`real-${prob.id}`} position={[x, y, z]}>
                <mesh position={[0, 3.6, 0]}>
                  <cylinderGeometry args={[0.14, 0.22, 7.2, 8]} />
                  <meshStandardMaterial color="#334155" clippingPlanes={realityClip} />
                </mesh>
                <mesh position={[0.8, 7.1, 0]}>
                  <boxGeometry args={[1.6, 0.25, 0.45]} />
                  <meshStandardMaterial color="#1e293b" clippingPlanes={realityClip} />
                </mesh>
                <mesh position={[1.3, 6.85, 0]}>
                  <sphereGeometry args={[0.4, 10, 10]} />
                  <meshStandardMaterial
                    color="#910029"
                    emissive="#910029"
                    emissiveIntensity={1.2}
                    clippingPlanes={realityClip}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      )}

      {/* OPTIMIZED STATE: Clean infrastructure fixes only (NO cars, NO people) */}
      {showOptimized && (
        <group>
          {problems.map((prob) => {
            const [x, y, z] = prob.position;
            const [w, h, d] = prob.dimensions;

            if (prob.type === "pothole") {
              return (
                <group key={`opt-${prob.id}`} position={[x, 0.05, z]}>
                  <mesh position={[0, 0.03, 0]}>
                    <cylinderGeometry args={[w * 0.65, w * 0.65, 0.05, 16]} />
                    <meshStandardMaterial
                      color="#334155"
                      roughness={0.65}
                      clippingPlanes={optimizedClip}
                    />
                  </mesh>
                </group>
              );
            }

            if (prob.type === "broken_sidewalk") {
              const showShowcase = activeMiniProjectId === "ex5" && prob.id === "PROB-002";
              return (
                <group key={`opt-${prob.id}`} position={[x, y, z]}>
                  <mesh position={[0, 0.06, 0]}>
                    <boxGeometry args={[w, h, d]} />
                    <meshStandardMaterial
                      color="#e2e8f0"
                      roughness={0.55}
                      clippingPlanes={optimizedClip}
                    />
                  </mesh>
                  <mesh position={[0, 0.16, d * 0.42]}>
                    <boxGeometry args={[w, 0.03, 0.28]} />
                    <meshStandardMaterial color="#facc15" clippingPlanes={optimizedClip} />
                  </mesh>
                  {showShowcase && (
                    <DetailedPerson3D
                      position={[0.6, 0.16, 0]}
                      shirtHex="#2563eb"
                      isWheelchair
                      clippingPlanes={optimizedClip}
                    />
                  )}
                </group>
              );
            }

            if (prob.type === "missing_green_buffer") {
              return (
                <group key={`opt-${prob.id}`} position={[x, y, z]}>
                  <mesh position={[0, 0.12, 0]}>
                    <boxGeometry args={[w, 0.2, d]} />
                    <meshStandardMaterial
                      color="#16a34a"
                      roughness={0.85}
                      clippingPlanes={optimizedClip}
                    />
                  </mesh>
                  {[-4.2, 0, 4.2].map((ox) => (
                    <DetailedTree3D
                      key={ox}
                      position={[ox, 0.16, 0]}
                      scale={0.9}
                      clippingPlanes={optimizedClip}
                    />
                  ))}
                </group>
              );
            }

            if (prob.type === "broken_streetlight") {
              return (
                <group key={`opt-${prob.id}`} position={[x, y, z]}>
                  <mesh position={[0, 3.6, 0]}>
                    <cylinderGeometry args={[0.14, 0.22, 7.2, 8]} />
                    <meshStandardMaterial color="#475569" clippingPlanes={optimizedClip} />
                  </mesh>
                  <mesh position={[0.8, 7.1, 0]}>
                    <boxGeometry args={[1.6, 0.25, 0.45]} />
                    <meshStandardMaterial color="#cbd5e1" clippingPlanes={optimizedClip} />
                  </mesh>
                  <mesh position={[1.3, 6.85, 0]}>
                    <sphereGeometry args={[0.45, 12, 12]} />
                    <meshStandardMaterial
                      color="#fef08a"
                      emissive="#fef08a"
                      emissiveIntensity={1.6}
                      clippingPlanes={optimizedClip}
                    />
                  </mesh>
                  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.4, 0.08, 0]}>
                    <circleGeometry args={[5.5, 18]} />
                    <meshBasicMaterial
                      color="#fde047"
                      transparent
                      opacity={0.18}
                      clippingPlanes={optimizedClip}
                    />
                  </mesh>
                </group>
              );
            }

            if (prob.type === "missing_school_crosswalk") {
              const stripes = [-4.2, -2.5, -0.8, 0.9, 2.6, 4.3];
              const showShowcase = activeMiniProjectId === "ex1" && prob.id === "PROB-009";
              return (
                <group key={`opt-${prob.id}`} position={[x, y, z]}>
                  <DetailedSchool3D position={[0, 0, -14.2]} clippingPlanes={optimizedClip} />
                  {stripes.map((sz, idx) => (
                    <mesh key={idx} position={[0, 0.055, sz]}>
                      <boxGeometry args={[4.6, 0.04, 0.95]} />
                      <meshStandardMaterial
                        color="#f8fafc"
                        roughness={0.45}
                        clippingPlanes={optimizedClip}
                      />
                    </mesh>
                  ))}
                  {showShowcase && (
                    <>
                      <DetailedCar3D
                        position={[-5.4, 0.05, 2.8]}
                        color="#f8fafc"
                        clippingPlanes={optimizedClip}
                      />
                      <DetailedPerson3D
                        position={[-0.7, 0.08, -1.6]}
                        shirtHex="#2563eb"
                        bagHex="#facc15"
                        isChild
                        clippingPlanes={optimizedClip}
                      />
                      <DetailedPerson3D
                        position={[0.7, 0.08, 0.8]}
                        shirtHex="#16a34a"
                        bagHex="#910029"
                        isChild
                        clippingPlanes={optimizedClip}
                      />
                    </>
                  )}
                  {[-2.8, 2.8].map((bx) => (
                    <group key={bx}>
                      <mesh position={[bx, 0.45, -6.3]}>
                        <cylinderGeometry args={[0.08, 0.08, 0.85, 8]} />
                        <meshStandardMaterial color="#facc15" clippingPlanes={optimizedClip} />
                      </mesh>
                      <mesh position={[bx, 0.45, 6.3]}>
                        <cylinderGeometry args={[0.08, 0.08, 0.85, 8]} />
                        <meshStandardMaterial color="#facc15" clippingPlanes={optimizedClip} />
                      </mesh>
                    </group>
                  ))}
                  <DetailedSpeedbump3D
                    position={[-7.5, 0.04, 0]}
                    lengthZ={d - 0.6}
                    normed
                    clippingPlanes={optimizedClip}
                  />
                  <group position={[-4.5, 0, -6.6]}>
                    <mesh position={[0, 1.7, 0]}>
                      <cylinderGeometry args={[0.08, 0.08, 3.4, 8]} />
                      <meshStandardMaterial color="#475569" clippingPlanes={optimizedClip} />
                    </mesh>
                    <mesh position={[0, 3.2, 0]}>
                      <boxGeometry args={[1.05, 1.05, 0.14]} />
                      <meshStandardMaterial
                        color="#facc15"
                        emissive="#eab308"
                        emissiveIntensity={0.2}
                        clippingPlanes={optimizedClip}
                      />
                    </mesh>
                  </group>
                </group>
              );
            }

            if (prob.type === "chaotic_speedbumps") {
              return (
                <group key={`opt-${prob.id}`} position={[x, y, z]}>
                  <DetailedSpeedbump3D
                    position={[0, 0.04, 0]}
                    lengthZ={d - 1.6}
                    normed
                    clippingPlanes={optimizedClip}
                  />
                </group>
              );
            }

            return null;
          })}

          <group ref={arrowGroupRef}>
            {relocations.map((prob) => {
              const from = prob.position;
              const to = prob.relocateTo!;
              const dx = to[0] - from[0];
              const dz = to[2] - from[2];
              const dist = Math.hypot(dx, dz);
              const angle = Math.atan2(dx, dz);

              return (
                <group key={`reloc-${prob.id}`}>
                  <DetailedRecyclingShelter3D
                    position={[to[0], to[1], to[2]]}
                    clippingPlanes={optimizedClip}
                  />
                  <mesh
                    position={[(from[0] + to[0]) / 2, 0.7, (from[2] + to[2]) / 2]}
                    rotation={[0, angle, 0]}
                  >
                    <boxGeometry args={[0.5, 0.16, Math.max(1, dist - 2.6)]} />
                    <meshStandardMaterial
                      color="#10b981"
                      emissive="#10b981"
                      emissiveIntensity={0.8}
                      clippingPlanes={optimizedClip}
                    />
                  </mesh>
                  <mesh
                    position={[to[0] - (dx / dist) * 2.2, 0.75, to[2] - (dz / dist) * 2.2]}
                    rotation={[Math.PI / 2, 0, -angle]}
                  >
                    <coneGeometry args={[1.1, 2.2, 3]} />
                    <meshStandardMaterial
                      color="#ecf4f7"
                      emissive="#10b981"
                      emissiveIntensity={1.0}
                      clippingPlanes={optimizedClip}
                    />
                  </mesh>
                </group>
              );
            })}
          </group>
        </group>
      )}

      {/* IOT SMART BUILDING & RETAIL SAFETY OVERLAYS (Gaz, Incendie, Eau, Inondation, Supermarché) */}
      {[
        {
          id: "iot1",
          pos: [-56, 0, -58] as [number, number, number],
          rotY: 0.78,
          floorY: 13.0,
          boxSize: [19.5, 3.2, 19.5] as [number, number, number],
          label: "IOT-GAZ-FEU · Étage 4 · Appt N° 14",
          hazardKind: "fire_gas" as const,
          dispatchOffset: [16, 0, 14] as [number, number, number],
        },
        {
          id: "iot2",
          pos: [58, 0, -134] as [number, number, number],
          rotY: 0.574,
          floorY: 6.3,
          boxSize: [14.5, 3.1, 22] as [number, number, number],
          label: "IOT-EAU-INOND · Étage 2 · Appt N° 08",
          hazardKind: "water_flood" as const,
          dispatchOffset: [-14, 0, 18] as [number, number, number],
        },
        {
          id: "iot3",
          pos: [194, 0, 2] as [number, number, number],
          rotY: 0.574,
          floorY: 1.8,
          boxSize: [14.6, 3.4, 20] as [number, number, number],
          label: "IOT-SUP · RDC · Magasin N° 03",
          hazardKind: "retail_multi" as const,
          dispatchOffset: [-15, 0, 16] as [number, number, number],
        },
      ].map((iot) => {
        const isFocused = activeMiniProjectId === iot.id;
        return (
          <group key={iot.id} position={iot.pos}>
            {/* Roof IoT Sensor Beacon (clickable on 3D Map) */}
            <group
              position={[0, iot.floorY + 3.2, 0]}
              onClick={(e) => {
                e.stopPropagation();
                selectMiniProject(iot.id);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                document.body.style.cursor = "auto";
              }}
            >
              <mesh>
                <octahedronGeometry args={[isFocused ? 2.1 : 1.35, 0]} />
                <meshStandardMaterial
                  color={isFocused ? "#06b6d4" : "#38bdf8"}
                  emissive={isFocused ? "#06b6d4" : "#0284c7"}
                  emissiveIntensity={isFocused ? 1.8 : 0.9}
                />
              </mesh>
            </group>

            {/* Reality ("Sans l'idée"): unlocalized hazard plume / floodwater */}
            {showReality && isFocused && (
              <group rotation={[0, iot.rotY, 0]}>
                <mesh position={[0, iot.floorY, 0]}>
                  <boxGeometry args={iot.boxSize} />
                  <meshStandardMaterial
                    color={iot.hazardKind === "water_flood" ? "#2563eb" : "#ef4444"}
                    emissive={iot.hazardKind === "water_flood" ? "#1d4ed8" : "#dc2626"}
                    emissiveIntensity={0.85}
                    transparent
                    opacity={0.58}
                    clippingPlanes={realityClip}
                  />
                </mesh>
                {iot.hazardKind === "water_flood" ? (
                  <mesh position={[0, 0.22, 8]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[24, 22]} />
                    <meshStandardMaterial
                      color="#2563eb"
                      transparent
                      opacity={0.62}
                      clippingPlanes={realityClip}
                    />
                  </mesh>
                ) : (
                  <mesh position={[0, iot.floorY + 3.6, 6]}>
                    <dodecahedronGeometry args={[2.8, 0]} />
                    <meshStandardMaterial
                      color="#f97316"
                      emissive="#ef4444"
                      emissiveIntensity={1.1}
                      transparent
                      opacity={0.78}
                      clippingPlanes={realityClip}
                    />
                  </mesh>
                )}
              </group>
            )}

            {/* Optimized ("Avec Madina Twin"): exact floor IoT ring + AI emergency response */}
            {showOptimized && isFocused && (
              <group>
                <group rotation={[0, iot.rotY, 0]}>
                  <mesh position={[0, iot.floorY, 0]}>
                    <boxGeometry args={iot.boxSize} />
                    <meshStandardMaterial
                      color="#06b6d4"
                      emissive="#10b981"
                      emissiveIntensity={0.9}
                      transparent
                      opacity={0.48}
                      clippingPlanes={optimizedClip}
                    />
                  </mesh>
                </group>

                <group position={[0, iot.floorY, 0]}>
                  <DetectionBoundingBox
                    width={iot.boxSize[0]}
                    height={iot.boxSize[1]}
                    depth={iot.boxSize[2]}
                    color="#06b6d4"
                    label={iot.label}
                    isSelected
                  />
                </group>

                {/* Emergency units dispatched by AI (Pompiers + Police) */}
                <DetailedCar3D
                  position={[iot.dispatchOffset[0], 0.05, iot.dispatchOffset[2]]}
                  color="#dc2626"
                  rotationY={0.6}
                  clippingPlanes={optimizedClip}
                />
                <DetailedCar3D
                  position={[iot.dispatchOffset[0] + 6, 0.05, iot.dispatchOffset[2] - 4]}
                  color="#1e3a8a"
                  rotationY={0.6}
                  clippingPlanes={optimizedClip}
                />
                <DetailedPerson3D
                  position={[iot.dispatchOffset[0] - 4, 0.05, iot.dispatchOffset[2] + 3]}
                  shirtHex="#16a34a"
                  clippingPlanes={optimizedClip}
                />
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}
