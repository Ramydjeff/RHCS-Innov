import { useState } from "react";
import { DetectionBoundingBox } from "../../assets/DetectionBoundingBox";
import { infrastructureItems } from "../data/environment";
import { useUrbanStore } from "../../store/useUrbanStore";

export default function InfrastructureLayer({
  onSelectId,
}: {
  onSelectId: (assetId: string) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const assets = useUrbanStore((state) => state.assets);
  const selectedAssetId = useUrbanStore((state) => state.selectedAssetId);
  const layers = useUrbanStore((state) => state.layers);
  const renderMode = useUrbanStore((state) => state.renderMode);
  const showTelemetryTags = useUrbanStore((state) => state.showTelemetryTags);
  const isBlueprint = renderMode === "blueprint";

  const visibleItems = infrastructureItems.filter((item) => {
    if (item.type === "street_light") return layers.street_lights;
    if (item.type === "waste_bin") return layers.waste_bins;
    return layers.equipment;
  });

  return (
    <group>
      {visibleItems.map((item) => {
        const liveAsset = assets.find((a) => a.asset_id === item.id);
        const liveStatus = liveAsset?.status ?? item.status;
        const observedRadius = liveAsset?.observed_radius_m ?? 45;
        const isSelected = selectedAssetId === item.id;
        const isHovered = hoveredId === item.id;
        const [w, h, d] = item.dimensions;
        const emissive = isSelected
          ? "#910029"
          : isHovered
            ? "#4e5768"
            : "#000000";
        const emissiveIntensity = isSelected ? 0.3 : isHovered ? 0.15 : 0;

        const showBox =
          isSelected ||
          (showTelemetryTags &&
            (liveStatus !== "operational" || item.type === "camera"));
        const boxColor =
          liveStatus === "critical" || isSelected
            ? "#910029"
            : liveStatus === "warning"
              ? "#e11d48"
              : "#ECF4F7";

        return (
          <group
            key={item.id}
            position={[item.position[0], 0.14, item.position[2]]}
            rotation={[0, item.rotationY ?? 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectId(item.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredId(item.id);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              setHoveredId(null);
              document.body.style.cursor = "auto";
            }}
          >
            {item.type === "street_light" && (
              <group>
                <mesh position={[0, 0.3, 0]} castShadow>
                  <cylinderGeometry args={[0.22, 0.28, 0.6, 8]} />
                  <meshStandardMaterial color="#393f4b" roughness={0.5} />
                </mesh>
                <mesh position={[0, h / 2, 0]} castShadow>
                  <cylinderGeometry args={[0.09, 0.14, h, 8]} />
                  <meshStandardMaterial
                    color="#393f4b"
                    metalness={0.65}
                    roughness={0.35}
                    wireframe={isBlueprint}
                    emissive={emissive}
                    emissiveIntensity={emissiveIntensity}
                  />
                </mesh>
                <mesh position={[0.55, h - 0.2, 0]} castShadow>
                  <boxGeometry args={[1.15, 0.12, 0.16]} />
                  <meshStandardMaterial
                    color="#ECF4F7"
                    metalness={0.5}
                    roughness={0.35}
                    wireframe={isBlueprint}
                  />
                </mesh>
                <mesh position={[1.0, h - 0.3, 0]}>
                  <sphereGeometry args={[0.28, 12, 12]} />
                  <meshStandardMaterial
                    color={
                      liveStatus === "operational" ? "#ECF4F7" : "#910029"
                    }
                    emissive={
                      liveStatus === "operational" ? "#ECF4F7" : "#910029"
                    }
                    emissiveIntensity={liveStatus === "critical" ? 0.35 : 1.7}
                  />
                </mesh>
              </group>
            )}

            {item.type === "waste_bin" && (
              <group>
                <mesh position={[0, h / 2, 0]} castShadow>
                  <boxGeometry args={[w, h, d]} />
                  <meshStandardMaterial
                    color={
                      liveStatus === "critical"
                        ? "#910029"
                        : liveStatus === "warning"
                          ? "#6b2136"
                          : "#393f4b"
                    }
                    roughness={0.55}
                    wireframe={isBlueprint}
                    emissive={emissive}
                    emissiveIntensity={emissiveIntensity}
                  />
                </mesh>
                <mesh position={[0, h + 0.1, 0]}>
                  <boxGeometry args={[w * 1.1, 0.16, d * 1.1]} />
                  <meshStandardMaterial
                    color="#ECF4F7"
                    roughness={0.45}
                    wireframe={isBlueprint}
                  />
                </mesh>
              </group>
            )}

            {item.type === "camera" && (
              <group>
                <mesh position={[0, h / 2, 0]} castShadow>
                  <cylinderGeometry args={[0.12, 0.16, h, 8]} />
                  <meshStandardMaterial
                    color="#393f4b"
                    metalness={0.7}
                    roughness={0.35}
                    wireframe={isBlueprint}
                  />
                </mesh>
                <mesh position={[0.32, h - 0.15, 0.25]} rotation={[0.3, 0.6, 0]}>
                  <boxGeometry args={[0.45, 0.3, 0.7]} />
                  <meshStandardMaterial
                    color="#ECF4F7"
                    wireframe={isBlueprint}
                    emissive={emissive}
                    emissiveIntensity={isSelected ? 0.45 : 0}
                  />
                </mesh>
                <mesh
                  position={[1.3, h - 0.9, 1.3]}
                  rotation={[-Math.PI / 2.6, 0, -0.7]}
                >
                  <coneGeometry args={[2.2, 3.8, 12, 1, true]} />
                  <meshBasicMaterial
                    color="#910029"
                    transparent
                    opacity={0.28}
                    wireframe
                  />
                </mesh>

                {/* Observed zone projection when camera is selected */}
                {isSelected && (
                  <group position={[0, 0.08, 0]}>
                    <mesh rotation={[-Math.PI / 2, 0, 0]}>
                      <circleGeometry args={[observedRadius, 48]} />
                      <meshBasicMaterial
                        color="#910029"
                        transparent
                        opacity={0.14}
                      />
                    </mesh>
                    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
                      <ringGeometry
                        args={[observedRadius - 0.35, observedRadius, 48]}
                      />
                      <meshBasicMaterial
                        color="#910029"
                        transparent
                        opacity={0.85}
                      />
                    </mesh>
                  </group>
                )}
              </group>
            )}

            {showBox && (
              <DetectionBoundingBox
                width={w}
                height={h}
                depth={d}
                color={boxColor}
                label={
                  liveStatus === "operational"
                    ? item.id
                    : `${item.id} · ${liveStatus.toUpperCase()}`
                }
                isSelected={isSelected}
              />
            )}
          </group>
        );
      })}
    </group>
  );
}
