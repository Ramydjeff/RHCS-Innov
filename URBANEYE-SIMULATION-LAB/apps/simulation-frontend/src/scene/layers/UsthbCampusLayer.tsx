import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useUrbanStore } from "../../store/useUrbanStore";

const CAMPUS_TREES: [number, number, number][] = [
  // Around Auditorium & Grand Lac (Image 2 & 4)
  [-868, 668, 1.1],
  [-850, 682, 0.95],
  [-782, 650, 1.05],
  [-774, 672, 1.1],
  [-896, 610, 1.0],
  [-892, 588, 1.0],
  // Central Esplanade avenue
  [-788, 712, 0.95],
  [-756, 738, 1.0],
  [-744, 782, 1.0],
  [-818, 728, 1.05],
  [-802, 774, 0.95],
  // Around Bibliothèque Centrale
  [-662, 690, 1.0],
  [-662, 736, 1.0],
  [-580, 692, 1.05],
  [-580, 738, 1.0],
  // Around Bâtiment Circulaire & Radial Lawns (Image 1 & 4)
  [-848, 940, 1.15],
  [-852, 1020, 1.1],
  [-764, 945, 1.05],
  [-764, 1020, 1.1],
  [-730, 912, 1.0],
  [-730, 968, 1.05],
  [-728, 1030, 1.1],
  // Around Château d'Eau & FEI
  [-618, 905, 1.0],
  [-578, 905, 1.0],
  [-598, 985, 1.1],
  [-604, 1035, 1.05],
  // Around Western & Eastern Wings & Parking
  [-915, 955, 1.05],
  [-912, 1038, 1.05],
  [-455, 920, 1.0],
  [-382, 918, 1.0],
  [-455, 988, 1.0],
  [-382, 988, 1.0],
  // Along Eastern Faculty Corridor (Physique, Chimie, Biologie, Maths)
  [-362, 636, 1.0],
  [-362, 700, 1.0],
  [-362, 770, 1.0],
  [-362, 842, 1.0],
  [-350, 348, 1.05],
  // Along Grand Patio & Rectorat
  [-722, 570, 1.1],
  [-920, 675, 1.0],
  [-925, 748, 1.0],
];

/**
 * Renders the 105-hectare georeferenced USTHB Bab Ezzouar campus grounds:
 * - Campus turf lawn & perimeter wall
 * - Grand Lac (36.71407°N, 3.17905°E) & Petit Lac (36.71495°N, 3.17840°E) reflecting pools
 * - Monumental paved esplanade spine, cross-axes, and radial walkways
 * - Parking des Étudiants (36.71141°N, 3.18353°E) & Tramway corridor
 * - Instanced campus trees
 */
export default function UsthbCampusLayer() {
  const renderMode = useUrbanStore((state) => state.renderMode);
  const layers = useUrbanStore((state) => state.layers);
  const isBlueprint = renderMode === "blueprint";

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);

  const esplanadeProps = useMemo(() => {
    const start: [number, number] = [-814, 665];
    const end: [number, number] = [-723, 843];
    const dx = end[0] - start[0];
    const dz = end[1] - start[1];
    return {
      cx: (start[0] + end[0]) / 2,
      cz: (start[1] + end[1]) / 2,
      len: Math.hypot(dx, dz),
      rotY: Math.atan2(dx, dz),
    };
  }, []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    CAMPUS_TREES.forEach(([x, z, sc], idx) => {
      if (trunkRef.current) {
        dummy.position.set(x, 1.4 * sc, z);
        dummy.scale.set(0.26 * sc, 2.8 * sc, 0.26 * sc);
        dummy.updateMatrix();
        trunkRef.current.setMatrixAt(idx, dummy.matrix);
      }
      if (crownRef.current) {
        dummy.position.set(x, 4.4 * sc, z);
        dummy.scale.set(1.7 * sc, 4.4 * sc, 1.7 * sc);
        dummy.updateMatrix();
        crownRef.current.setMatrixAt(idx, dummy.matrix);
      }
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (crownRef.current) crownRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group>
      {/* Main USTHB Campus Green Grounds Pad */}
      <mesh position={[-850, 0.03, 790]} receiveShadow>
        <boxGeometry args={[1010, 0.08, 920]} />
        <meshStandardMaterial
          color="#233b33"
          roughness={0.96}
          wireframe={isBlueprint}
        />
      </mesh>

      {/* Southern Sports Complex Grounds Pad */}
      <mesh position={[-1250, 0.035, 1125]} receiveShadow>
        <boxGeometry args={[360, 0.08, 280]} />
        <meshStandardMaterial
          color="#213830"
          roughness={0.96}
          wireframe={isBlueprint}
        />
      </mesh>

      {/* North-East Math Wing Grounds Pad */}
      <mesh position={[-420, 0.035, 315]} receiveShadow>
        <boxGeometry args={[165, 0.08, 125]} />
        <meshStandardMaterial
          color="#233b33"
          roughness={0.96}
          wireframe={isBlueprint}
        />
      </mesh>

      {/* Grand Lac de l'USTHB (36.71407°N, 3.17905°E -> [-816.45, 658.06]) */}
      <group position={[-816.45, 0.08, 658.06]} rotation={[0, 0.873, 0]}>
        {/* White concrete perimeter coping parallel to the Auditorium facade */}
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[56, 0.18, 34]} />
          <meshStandardMaterial color="#d5dce3" roughness={0.75} wireframe={isBlueprint} />
        </mesh>
        {/* Reflective water surface */}
        <mesh position={[0, 0.18, 0]}>
          <boxGeometry args={[51, 0.05, 29]} />
          <meshStandardMaterial
            color="#116274"
            roughness={0.12}
            metalness={0.55}
            wireframe={isBlueprint}
          />
        </mesh>
        {/* Eastern extension wing of the reflecting basin */}
        <mesh position={[20, 0.08, 18]} receiveShadow>
          <boxGeometry args={[24, 0.18, 18]} />
          <meshStandardMaterial color="#d5dce3" roughness={0.75} wireframe={isBlueprint} />
        </mesh>
        <mesh position={[20, 0.18, 18]}>
          <boxGeometry args={[20, 0.05, 14]} />
          <meshStandardMaterial
            color="#116274"
            roughness={0.12}
            metalness={0.55}
            wireframe={isBlueprint}
          />
        </mesh>
      </group>

      {/* Petit Lac de l'USTHB (36.71495°N, 3.17840°E -> [-874.45, 560.40]) */}
      <group position={[-874.45, 0.08, 560.4]} rotation={[0, 0.35, 0]}>
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[42, 0.16, 26]} />
          <meshStandardMaterial color="#cfd7df" roughness={0.78} wireframe={isBlueprint} />
        </mesh>
        <mesh position={[0, 0.17, 0]}>
          <boxGeometry args={[38, 0.05, 22]} />
          <meshStandardMaterial
            color="#135d6e"
            roughness={0.14}
            metalness={0.5}
            wireframe={isBlueprint}
          />
        </mesh>
      </group>

      {/* Monumental Central Esplanade Spine (Grand Lac -> Le Serpent) */}
      <mesh
        position={[esplanadeProps.cx, 0.1, esplanadeProps.cz]}
        rotation={[0, esplanadeProps.rotY, 0]}
        receiveShadow
      >
        <boxGeometry args={[24, 0.12, esplanadeProps.len + 28]} />
        <meshStandardMaterial color="#9aa3ae" roughness={0.88} wireframe={isBlueprint} />
      </mesh>
      <mesh
        position={[esplanadeProps.cx, 0.165, esplanadeProps.cz]}
        rotation={[0, esplanadeProps.rotY, 0]}
      >
        <boxGeometry args={[4.5, 0.02, esplanadeProps.len + 20]} />
        <meshStandardMaterial color="#cfd6de" roughness={0.7} />
      </mesh>

      {/* Cross walkways linking Library, Grand Patio, Rectorat, and Radial Courts */}
      <mesh position={[-715, 0.095, 712]} rotation={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[340, 0.1, 12]} />
        <meshStandardMaterial color="#8c95a0" roughness={0.9} wireframe={isBlueprint} />
      </mesh>
      <mesh position={[-735, 0.095, 622]} rotation={[0, -0.35, 0]} receiveShadow>
        <boxGeometry args={[210, 0.1, 12]} />
        <meshStandardMaterial color="#8c95a0" roughness={0.9} wireframe={isBlueprint} />
      </mesh>
      {/* Walkway linking Le Serpent to Circular Building & Eastern/Western Wings */}
      <mesh position={[-745, 0.095, 965]} rotation={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[440, 0.1, 10]} />
        <meshStandardMaterial color="#848d98" roughness={0.9} wireframe={isBlueprint} />
      </mesh>

      {/* Parking des Étudiants USTHB (36.71141°N, 3.18353°E -> [-416.70, 953.24]) */}
      <group position={[-416.7, 0.08, 953.24]}>
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <boxGeometry args={[76, 0.1, 66]} />
          <meshStandardMaterial color="#272c35" roughness={0.92} wireframe={isBlueprint} />
        </mesh>
        {/* White painted parking aisle dividers */}
        {[-20, 0, 20].map((pz, idx) => (
          <mesh key={idx} position={[0, 0.1, pz]}>
            <boxGeometry args={[62, 0.02, 0.35]} />
            <meshStandardMaterial color="#dbe4ec" roughness={0.6} />
          </mesh>
        ))}
        {/* Curb divider islands */}
        {[-12, 12].map((px, idx) => (
          <mesh key={idx} position={[px, 0.13, 0]}>
            <boxGeometry args={[1.6, 0.12, 52]} />
            <meshStandardMaterial color="#64748b" roughness={0.85} />
          </mesh>
        ))}
      </group>

      {/* Algiers Tramway Corridor & Station USTHB along Boulevard de l'Université */}
      <group position={[-337, 0.09, 695]}>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[5.5, 0.08, 810]} />
          <meshStandardMaterial color="#2f3640" roughness={0.9} />
        </mesh>
        {[-1.2, 1.2].map((rx, idx) => (
          <mesh key={idx} position={[rx, 0.09, 0]}>
            <boxGeometry args={[0.14, 0.06, 805]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}
        {/* Station Tramway USTHB Canopy */}
        <mesh position={[0, 0.25, 0]} receiveShadow>
          <boxGeometry args={[6.8, 0.35, 36]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
        </mesh>
        <mesh position={[0, 3.2, 0]} castShadow>
          <boxGeometry args={[6.2, 0.28, 34]} />
          <meshStandardMaterial color="#0284c7" roughness={0.4} metalness={0.3} />
        </mesh>
      </group>

      {/* Low concrete perimeter border along Boulevard de l'Université */}
      <mesh position={[-346, 0.75, 705]} castShadow>
        <boxGeometry args={[0.6, 1.5, 810]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.85} wireframe={isBlueprint} />
      </mesh>

      {/* Instanced USTHB campus trees (2 GPU draw calls) */}
      {layers.equipment && (
        <>
          <instancedMesh
            ref={trunkRef}
            args={[undefined, undefined, CAMPUS_TREES.length]}
          >
            <cylinderGeometry args={[1, 1.25, 1, 6]} />
            <meshStandardMaterial color="#3c414b" roughness={0.9} wireframe={isBlueprint} />
          </instancedMesh>
          <instancedMesh
            ref={crownRef}
            args={[undefined, undefined, CAMPUS_TREES.length]}
          >
            <coneGeometry args={[1, 1, 7]} />
            <meshStandardMaterial color="#2f5b4e" roughness={0.85} wireframe={isBlueprint} />
          </instancedMesh>
        </>
      )}
    </group>
  );
}
