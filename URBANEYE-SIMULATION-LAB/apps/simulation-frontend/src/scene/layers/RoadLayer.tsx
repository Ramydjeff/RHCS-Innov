import { useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { DetectionBoundingBox } from "../../assets/DetectionBoundingBox";
import { useUrbanStore } from "../../store/useUrbanStore";
import { intersections, roads } from "../data/roads";

export default function RoadLayer({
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

  const crosswalkRef = useRef<THREE.InstancedMesh>(null);

  const crosswalkTransforms = useMemo(() => {
    const items: { x: number; z: number; rotY: number }[] = [];
    const offsets = [-3.6, -1.8, 0, 1.8, 3.6];
    for (const inter of intersections) {
      const [ix, iz] = inter.position;
      for (const offset of offsets) {
        items.push({ x: ix + offset, z: iz - inter.depth / 2 - 1.1, rotY: 0 });
        items.push({ x: ix + offset, z: iz + inter.depth / 2 + 1.1, rotY: 0 });
        items.push({
          x: ix - inter.width / 2 - 1.1,
          z: iz + offset,
          rotY: Math.PI / 2,
        });
        items.push({
          x: ix + inter.width / 2 + 1.1,
          z: iz + offset,
          rotY: Math.PI / 2,
        });
      }
    }
    return items;
  }, []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    if (crosswalkRef.current) {
      crosswalkTransforms.forEach((item, idx) => {
        dummy.position.set(item.x, 0.075, item.z);
        dummy.rotation.set(0, item.rotY, 0);
        dummy.scale.set(0.7, 0.01, 1.7);
        dummy.updateMatrix();
        crosswalkRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      crosswalkRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [crosswalkTransforms]);

  return (
    <group>
      {/* Streets & Boulevards */}
      {roads.map((road) => {
        const liveAsset = assets.find((a) => a.asset_id === road.id);
        const liveStatus = liveAsset?.status ?? road.status;
        const dx = road.end[0] - road.start[0];
        const dz = road.end[1] - road.start[1];
        const length = Math.sqrt(dx * dx + dz * dz);
        const angle = Math.atan2(dx, dz);
        const cx = (road.start[0] + road.end[0]) / 2;
        const cz = (road.start[1] + road.end[1]) / 2;
        const isSelected = selectedAssetId === road.id;
        const isHovered = hoveredId === road.id;
        const showBox =
          isSelected || (showTelemetryTags && liveStatus !== "operational");

        const tagLabel =
          liveStatus === "operational"
            ? road.id
            : `${road.id} · ${liveStatus.toUpperCase()}`;

        return (
          <group
            key={road.id}
            position={[cx, 0, cz]}
            rotation={[0, angle, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectId(road.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredId(road.id);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              setHoveredId(null);
              document.body.style.cursor = "auto";
            }}
          >
            <mesh position={[0, 0.03, 0]} receiveShadow>
              <boxGeometry args={[road.width, 0.06, length]} />
              <meshStandardMaterial
                color={
                  liveStatus === "critical"
                    ? "#4b1626"
                    : liveStatus === "warning"
                      ? "#2e242a"
                      : "#22262e"
                }
                roughness={0.92}
                wireframe={isBlueprint}
                emissive={
                  isSelected ? "#910029" : isHovered ? "#4e5768" : "#000000"
                }
                emissiveIntensity={isSelected ? 0.3 : isHovered ? 0.14 : 0}
              />
            </mesh>

            <mesh position={[0, 0.065, 0]}>
              <boxGeometry
                args={[road.type === "main" ? 0.22 : 0.15, 0.01, length * 0.96]}
              />
              <meshStandardMaterial color="#ECF4F7" roughness={0.65} />
            </mesh>

            {showBox && (
              <DetectionBoundingBox
                width={road.width}
                height={0.3}
                depth={length}
                color={liveStatus === "critical" ? "#910029" : "#ECF4F7"}
                label={tagLabel}
                isSelected={isSelected}
              />
            )}
          </group>
        );
      })}

      {/* 25 Clickable Georeferenced Intersections */}
      {intersections.map((inter) => {
        const liveStatus =
          assets.find((a) => a.asset_id === inter.id)?.status ?? "operational";
        const isSelected = selectedAssetId === inter.id;
        const isHovered = hoveredId === inter.id;
        return (
          <group
            key={inter.id}
            position={[inter.position[0], 0.04, inter.position[1]]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectId(inter.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredId(inter.id);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              setHoveredId(null);
              document.body.style.cursor = "auto";
            }}
          >
            <mesh receiveShadow>
              <boxGeometry args={[inter.width + 0.4, 0.06, inter.depth + 0.4]} />
              <meshStandardMaterial
                color={liveStatus === "warning" ? "#3b232b" : "#252a33"}
                roughness={0.92}
                wireframe={isBlueprint}
                emissive={
                  isSelected ? "#910029" : isHovered ? "#4e5768" : "#000000"
                }
                emissiveIntensity={isSelected ? 0.35 : isHovered ? 0.18 : 0}
              />
            </mesh>
            {(isSelected || (showTelemetryTags && liveStatus !== "operational")) && (
              <DetectionBoundingBox
                width={inter.width + 0.8}
                height={0.4}
                depth={inter.depth + 0.8}
                color={liveStatus === "warning" ? "#f59e0b" : "#38bdf8"}
                label={inter.id}
                isSelected={isSelected}
              />
            )}
          </group>
        );
      })}

      {/* 500 zebra crosswalk stripes batched into 1 draw call */}
      <instancedMesh
        ref={crosswalkRef}
        args={[undefined, undefined, crosswalkTransforms.length]}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ECF4F7" roughness={0.6} />
      </instancedMesh>
    </group>
  );
}
