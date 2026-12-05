import { useMemo, useState } from "react";
import { DetectionBoundingBox } from "../../assets/DetectionBoundingBox";
import { computeOptimalBinPlacements } from "../../madina/BinPlacementEngine";
import { useUrbanStore } from "../../store/useUrbanStore";
import { DetailedRecyclingShelter3D } from "../prefabs/Madina3DPrefabs";

/**
 * Renders AI-calculated optimal waste bin shelters on the 3D map
 * based on 3D building population, inter-bin spacing, sensitive-building setback, and road access.
 */
export default function AiBinPlacementLayer() {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const assets = useUrbanStore((state) => state.assets);
  const showAiBinsLayer = useUrbanStore((state) => state.showAiBinsLayer);
  const goToGpsDirect = useUrbanStore((state) => state.goToGpsDirect);

  const proposals = useMemo(
    () => computeOptimalBinPlacements(assets),
    [assets]
  );

  if (!showAiBinsLayer) return null;

  return (
    <group>
      {proposals.map((bin) => {
        const isHovered = hoveredId === bin.id;
        return (
          <group
            key={bin.id}
            position={[bin.position[0], 0.16, bin.position[2]]}
            onClick={(e) => {
              e.stopPropagation();
              goToGpsDirect(bin.lat, bin.lng, `${bin.id} · ${bin.zone}`);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredId(bin.id);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              setHoveredId(null);
              document.body.style.cursor = "auto";
            }}
          >
            <DetailedRecyclingShelter3D position={[0, 0, 0]} />
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
              <ringGeometry args={[3.4, 4.1, 24]} />
              <meshBasicMaterial
                color="#10b981"
                transparent
                opacity={isHovered ? 0.95 : 0.65}
              />
            </mesh>
            <DetectionBoundingBox
              width={4.6}
              height={3.4}
              depth={3.4}
              color="#10b981"
              label={`${bin.id} · ${bin.recommendedBins} bacs (${bin.servedPopulation} hab.)`}
              isSelected={isHovered}
            />
          </group>
        );
      })}
    </group>
  );
}
