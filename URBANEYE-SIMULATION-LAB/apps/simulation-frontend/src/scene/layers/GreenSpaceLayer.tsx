import { useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { DetectionBoundingBox } from "../../assets/DetectionBoundingBox";
import { useUrbanStore } from "../../store/useUrbanStore";
import { greenSpaces, trees } from "../data/environment";

export default function GreenSpaceLayer({
  onSelectId,
}: {
  onSelectId: (assetId: string) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const assets = useUrbanStore((state) => state.assets);
  const selectedAssetId = useUrbanStore((state) => state.selectedAssetId);
  const renderMode = useUrbanStore((state) => state.renderMode);
  const showTelemetryTags = useUrbanStore((state) => state.showTelemetryTags);
  const isBlueprint = renderMode === "blueprint";

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const foliageLowRef = useRef<THREE.InstancedMesh>(null);
  const foliageHighRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    trees.forEach((t, idx) => {
      const [w, h] = t.dimensions;
      const [x, , z] = t.position;

      if (trunkRef.current) {
        dummy.position.set(x, 1.4, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.22, 2.5, 0.22);
        dummy.updateMatrix();
        trunkRef.current.setMatrixAt(idx, dummy.matrix);
      }
      if (foliageLowRef.current) {
        dummy.position.set(x, 3.2, z);
        dummy.scale.set(w * 0.54, h * 0.45, w * 0.54);
        dummy.updateMatrix();
        foliageLowRef.current.setMatrixAt(idx, dummy.matrix);
      }
      if (foliageHighRef.current) {
        dummy.position.set(x, 4.4, z);
        dummy.scale.set(w * 0.38, h * 0.42, w * 0.38);
        dummy.updateMatrix();
        foliageHighRef.current.setMatrixAt(idx, dummy.matrix);
      }
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (foliageLowRef.current)
      foliageLowRef.current.instanceMatrix.needsUpdate = true;
    if (foliageHighRef.current)
      foliageHighRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  const selectedTree = trees.find((t) => t.id === selectedAssetId);

  return (
    <group>
      {greenSpaces.map((g) => {
        const liveStatus =
          assets.find((a) => a.asset_id === g.id)?.status ?? g.status;
        const isSelected = selectedAssetId === g.id;
        const isHovered = hoveredId === g.id;
        const showBox =
          isSelected || (showTelemetryTags && liveStatus !== "operational");
        const [w, h, d] = g.dimensions;
        return (
          <group
            key={g.id}
            position={[g.position[0], 0.14, g.position[2]]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectId(g.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredId(g.id);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              setHoveredId(null);
              document.body.style.cursor = "auto";
            }}
          >
            <mesh position={[0, h / 2, 0]} receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial
                color={
                  liveStatus !== "operational"
                    ? "#5e2a3a"
                    : g.id === "GREEN-0001" || g.id === "GREEN-0002"
                      ? "#1f5f58"
                      : "#2b4542"
                }
                roughness={0.95}
                wireframe={isBlueprint}
                emissive={
                  isSelected ? "#910029" : isHovered ? "#4e5768" : "#000000"
                }
                emissiveIntensity={isSelected ? 0.25 : isHovered ? 0.1 : 0}
              />
            </mesh>
            {(g.id === "GREEN-0001" || g.id === "GREEN-0002") && (
              <group position={[0, h + 0.02, 0]}>
                <mesh>
                  <boxGeometry args={[w * 0.86, 0.02, 0.25]} />
                  <meshStandardMaterial color="#ecf4f7" />
                </mesh>
                <mesh position={[0, 0, -d * 0.42]}>
                  <boxGeometry args={[w * 0.86, 0.02, 0.25]} />
                  <meshStandardMaterial color="#ecf4f7" />
                </mesh>
                <mesh position={[0, 0, d * 0.42]}>
                  <boxGeometry args={[w * 0.86, 0.02, 0.25]} />
                  <meshStandardMaterial color="#ecf4f7" />
                </mesh>
              </group>
            )}
            {showBox && (
              <DetectionBoundingBox
                width={w}
                height={h + 0.4}
                depth={d}
                color="#910029"
                label={
                  liveStatus === "operational"
                    ? g.id
                    : `${g.id} · ${liveStatus.toUpperCase()}`
                }
                isSelected={isSelected}
              />
            )}
          </group>
        );
      })}

      {/* 28 trees batched into 3 GPU instanced draw calls */}
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, trees.length]}
      >
        <cylinderGeometry args={[1, 1.2, 1, 6]} />
        <meshStandardMaterial
          color="#393f4b"
          roughness={0.9}
          wireframe={isBlueprint}
        />
      </instancedMesh>

      <instancedMesh
        ref={foliageLowRef}
        args={[undefined, undefined, trees.length]}
        onClick={(e) => {
          e.stopPropagation();
          if (e.instanceId !== undefined && trees[e.instanceId]) {
            onSelectId(trees[e.instanceId].id);
          }
        }}
      >
        <coneGeometry args={[1, 1, 7]} />
        <meshStandardMaterial
          color="#335751"
          roughness={0.85}
          wireframe={isBlueprint}
        />
      </instancedMesh>

      <instancedMesh
        ref={foliageHighRef}
        args={[undefined, undefined, trees.length]}
      >
        <coneGeometry args={[1, 1, 7]} />
        <meshStandardMaterial
          color="#3f6b63"
          roughness={0.85}
          wireframe={isBlueprint}
        />
      </instancedMesh>

      {selectedTree && (
        <group position={[selectedTree.position[0], 0.14, selectedTree.position[2]]}>
          <DetectionBoundingBox
            width={selectedTree.dimensions[0]}
            height={selectedTree.dimensions[1]}
            depth={selectedTree.dimensions[2]}
            color="#910029"
            label={selectedTree.id}
            isSelected
          />
        </group>
      )}
    </group>
  );
}
