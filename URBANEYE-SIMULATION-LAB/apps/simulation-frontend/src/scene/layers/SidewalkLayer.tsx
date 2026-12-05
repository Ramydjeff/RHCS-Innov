import { useLayoutEffect, useRef, useState } from "react";
import { Grid } from "@react-three/drei";
import * as THREE from "three";
import { DetectionBoundingBox } from "../../assets/DetectionBoundingBox";
import { useUrbanStore } from "../../store/useUrbanStore";
import { pedestrianZones, sidewalkBlocks } from "../data/environment";

const CONTEXT_BLOCKS: {
  pos: [number, number, number];
  size: [number, number, number];
}[] = [
  { pos: [-310, 10, -110], size: [32, 20, 44] },
  { pos: [-315, 13, 65], size: [28, 26, 48] },
  { pos: [310, 11, -90], size: [34, 22, 46] },
  { pos: [315, 9, 85], size: [30, 18, 42] },
  { pos: [-95, 12, -310], size: [46, 24, 30] },
  { pos: [95, 15, -312], size: [42, 30, 28] },
  { pos: [-90, 10, 310], size: [44, 20, 30] },
  { pos: [100, 13, 312], size: [42, 26, 28] },
];

export default function SidewalkLayer({
  showSidewalks,
  showPedestrianZones,
  onBackgroundClick,
  onSelectId,
}: {
  showSidewalks: boolean;
  showPedestrianZones: boolean;
  onBackgroundClick: () => void;
  onSelectId: (assetId: string) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const assets = useUrbanStore((state) => state.assets);
  const selectedAssetId = useUrbanStore((state) => state.selectedAssetId);
  const renderMode = useUrbanStore((state) => state.renderMode);
  const showTelemetryTags = useUrbanStore((state) => state.showTelemetryTags);
  const isBlueprint = renderMode === "blueprint";

  const sidewalkRef = useRef<THREE.InstancedMesh>(null);
  const contextRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    if (sidewalkRef.current) {
      sidewalkBlocks.forEach((block, idx) => {
        dummy.position.set(
          block.position[0],
          block.dimensions[1] / 2,
          block.position[2]
        );
        dummy.rotation.set(0, block.rotationY ?? 0, 0);
        dummy.scale.set(...block.dimensions);
        dummy.updateMatrix();
        sidewalkRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      sidewalkRef.current.instanceMatrix.needsUpdate = true;
    }
    if (contextRef.current) {
      CONTEXT_BLOCKS.forEach((block, idx) => {
        dummy.position.set(...block.pos);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(...block.size);
        dummy.updateMatrix();
        contextRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      contextRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.02, 0]}
        receiveShadow
        onClick={onBackgroundClick}
      >
        <planeGeometry args={[4200, 4200]} />
        <meshStandardMaterial color="#1d2128" roughness={0.95} />
      </mesh>

      {/* 36 sidewalk superblocks batched into 1 draw call */}
      <instancedMesh
        ref={sidewalkRef}
        args={[undefined, undefined, sidewalkBlocks.length]}
        visible={showSidewalks}
        receiveShadow
        onClick={onBackgroundClick}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#393f4b"
          roughness={0.86}
          wireframe={isBlueprint}
        />
      </instancedMesh>

      {/* Pedestrian Plazas */}
      {showPedestrianZones &&
        pedestrianZones.map((zone) => {
          const liveStatus =
            assets.find((a) => a.asset_id === zone.id)?.status ?? zone.status;
          const isSelected = selectedAssetId === zone.id;
          const isHovered = hoveredId === zone.id;
          const showBox =
            isSelected || (showTelemetryTags && liveStatus !== "operational");
          const [w, h, d] = zone.dimensions;
          return (
            <group
              key={zone.id}
              position={zone.position}
              onClick={(e) => {
                e.stopPropagation();
                onSelectId(zone.id);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredId(zone.id);
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                setHoveredId(null);
                document.body.style.cursor = "auto";
              }}
            >
              <mesh position={[0, h / 2 + 0.08, 0]} receiveShadow>
                <boxGeometry args={[w, h, d]} />
                <meshStandardMaterial
                  color={
                    liveStatus === "critical"
                      ? "#cfa8b4"
                      : liveStatus === "warning"
                        ? "#d8c8cf"
                        : "#c8d6df"
                  }
                  roughness={0.8}
                  wireframe={isBlueprint}
                  emissive={
                    isSelected ? "#910029" : isHovered ? "#4e5768" : "#000000"
                  }
                  emissiveIntensity={isSelected ? 0.25 : isHovered ? 0.12 : 0}
                />
              </mesh>
              <mesh position={[0, h + 0.09, 0]}>
                <boxGeometry args={[w * 0.72, 0.02, d * 0.72]} />
                <meshStandardMaterial color="#9fb0bd" roughness={0.85} />
              </mesh>
              {showBox && (
                <DetectionBoundingBox
                  width={w}
                  height={h + 0.4}
                  depth={d}
                  color="#910029"
                  label={
                    liveStatus === "operational"
                      ? zone.id
                      : `${zone.id} · ${liveStatus.toUpperCase()}`
                  }
                  isSelected={isSelected}
                />
              )}
            </group>
          );
        })}

      {/* Outer horizon silhouettes batched into 1 draw call */}
      <instancedMesh
        ref={contextRef}
        args={[undefined, undefined, CONTEXT_BLOCKS.length]}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#242932"
          roughness={0.92}
          transparent
          opacity={0.72}
        />
      </instancedMesh>

      <Grid
        position={[0, 0.005, 0]}
        args={[620, 620]}
        cellSize={20}
        cellThickness={0.35}
        cellColor="#393f4b"
        sectionSize={100}
        sectionThickness={0.75}
        sectionColor="#637185"
        fadeDistance={560}
        fadeStrength={1.25}
      />
    </group>
  );
}
