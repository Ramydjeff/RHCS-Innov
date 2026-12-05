import { Html } from "@react-three/drei";

export function DetectionBoundingBox({
  width,
  height,
  depth,
  color,
  label,
  isSelected,
}: {
  width: number;
  height: number;
  depth: number;
  color: string;
  label: string;
  isSelected: boolean;
}) {
  const pad = 0.55;
  const bh = Math.max(height, 0.5);
  return (
    <group>
      <mesh position={[0, bh / 2, 0]}>
        <boxGeometry args={[width + pad, bh + pad, depth + pad]} />
        <meshBasicMaterial
          color={color}
          wireframe
          transparent
          opacity={isSelected ? 0.92 : 0.65}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
        <ringGeometry
          args={[
            Math.max(width, depth) * 0.56 + 0.35,
            Math.max(width, depth) * 0.56 + 0.6,
            32,
          ]}
        />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isSelected ? 0.95 : 0.6}
        />
      </mesh>
      <Html
        position={[0, bh + 1.8, 0]}
        center
        distanceFactor={125}
        zIndexRange={[10, 0]}
      >
        <div className={`cv-tag ${isSelected ? "cv-tag-selected" : ""}`}>
          <span className="cv-tag-dot" style={{ background: color }} />
          <span>{label}</span>
        </div>
      </Html>
    </group>
  );
}
