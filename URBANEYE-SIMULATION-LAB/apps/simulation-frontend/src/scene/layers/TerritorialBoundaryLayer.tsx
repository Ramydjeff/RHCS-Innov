import { useMemo } from "react";
import { Line } from "@react-three/drei";
import { DetectionBoundingBox } from "../../assets/DetectionBoundingBox";
import {
  BAB_EZZOUAR_PERIMETER,
  formatLatLng,
  getPerimeterCornersLatLng,
} from "../../geospatial/GeoReference";
import { useUrbanStore } from "../../store/useUrbanStore";

/**
 * Renders the georeferenced administrative perimeter (Commune / Daïra / Wilaya),
 * geodetic corner beacons, internal quartier limits, cardinal North indicator,
 * and any active GPS direct navigation target.
 */
export default function TerritorialBoundaryLayer() {
  const activeAdminScope = useUrbanStore((state) => state.activeAdminScope);
  const activeGpsTarget = useUrbanStore((state) => state.activeGpsTarget);
  const { minX, maxX, minZ, maxZ } = BAB_EZZOUAR_PERIMETER.boundsMeters;
  const corners = useMemo(() => getPerimeterCornersLatLng(), []);

  const outerLoop = useMemo<[number, number, number][]>(
    () => [
      [minX, 0.25, minZ],
      [maxX, 0.25, minZ],
      [maxX, 0.25, maxZ],
      [minX, 0.25, maxZ],
      [minX, 0.25, minZ],
    ],
    [minX, maxX, minZ, maxZ]
  );

  // Inner core perimeter (Ring 1 central civic/university zone)
  const coreLoop = useMemo<[number, number, number][]>(
    () => [
      [-91, 0.22, -91],
      [91, 0.22, -91],
      [91, 0.22, 91],
      [-91, 0.22, 91],
      [-91, 0.22, -91],
    ],
    []
  );

  // Wider Commune Bab Ezzouar 3D bounding loop enclosing all landmarks & USTHB
  const communeLoop = useMemo<[number, number, number][]>(
    () => [
      [-1500, 0.25, -680],
      [1180, 0.25, -680],
      [1180, 0.25, 1340],
      [-1500, 0.25, 1340],
      [-1500, 0.25, -680],
    ],
    []
  );

  // Georeferenced USTHB 105-ha Campus Perimeter (WGS84 Bab Ezzouar)
  const usthbLoop = useMemo<[number, number, number][]>(
    () => [
      [-335, 0.28, 250],
      [-335, 0.28, 1130],
      [-1425, 0.28, 1270],
      [-1055, 0.28, 515],
      [-470, 0.28, 250],
      [-335, 0.28, 250],
    ],
    []
  );

  const scopeColor =
    activeAdminScope === "wilaya"
      ? "#38bdf8"
      : activeAdminScope === "daira"
        ? "#f59e0b"
        : "#e11d48";

  return (
    <group>
      {/* Active administrative perimeter border */}
      <Line
        points={outerLoop}
        color={scopeColor}
        lineWidth={2.2}
        dashed
        dashSize={8}
        gapSize={4}
      />

      {/* Wider Bab Ezzouar Commune perimeter */}
      <Line
        points={communeLoop}
        color="#10b981"
        lineWidth={1.6}
        dashed
        dashSize={18}
        gapSize={10}
      />

      {/* Georeferenced USTHB Campus perimeter */}
      <Line
        points={usthbLoop}
        color="#38bdf8"
        lineWidth={1.8}
        dashed
        dashSize={14}
        gapSize={8}
      />

      {/* Inner administrative quartier zone demarcation */}
      <Line
        points={coreLoop}
        color="#64748b"
        lineWidth={1.2}
        dashed
        dashSize={5}
        gapSize={4}
      />

      {/* 4 Geodetic corner monuments (bornes géodésiques) */}
      {corners.map((corner) => (
        <group
          key={corner.id}
          position={[corner.position[0], 0, corner.position[2]]}
        >
          <mesh position={[0, 1.4, 0]}>
            <cylinderGeometry args={[0.55, 0.85, 2.8, 6]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 3.1, 0]}>
            <octahedronGeometry args={[0.85, 0]} />
            <meshStandardMaterial
              color={scopeColor}
              emissive={scopeColor}
              emissiveIntensity={1.1}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, 0]}>
            <ringGeometry args={[1.6, 2.2, 24]} />
            <meshBasicMaterial color={scopeColor} transparent opacity={0.65} />
          </mesh>
        </group>
      ))}

      {/* Cardinal North georeference arrow (-Z = Geographic North) */}
      <group position={[0, 0.2, minZ - 14]}>
        <mesh position={[0, 0.15, 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[3.2, 7.5, 3]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={0.6}
          />
        </mesh>
        <mesh position={[0, 0.12, 8]}>
          <boxGeometry args={[1.1, 0.2, 6]} />
          <meshStandardMaterial color="#ecf4f7" />
        </mesh>
      </group>

      {/* Active GPS Direct Target Marker */}
      {activeGpsTarget && (
        <group position={[activeGpsTarget.x, 0.25, activeGpsTarget.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
            <ringGeometry args={[2.6, 3.6, 28]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.9} />
          </mesh>
          <mesh position={[0, 6.5, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 13, 8]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#38bdf8"
              emissiveIntensity={1.0}
            />
          </mesh>
          <mesh position={[0, 13.8, 0]}>
            <octahedronGeometry args={[1.6, 0]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#38bdf8"
              emissiveIntensity={1.6}
            />
          </mesh>
          <DetectionBoundingBox
            width={6}
            height={14}
            depth={6}
            color="#38bdf8"
            label={formatLatLng(activeGpsTarget.lat, activeGpsTarget.lng)}
            isSelected
          />
        </group>
      )}
    </group>
  );
}
