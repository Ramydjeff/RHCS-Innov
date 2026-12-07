import { useMemo } from "react";
import * as THREE from "three";
import type { AssetStatus } from "../../assets/asset.types";

export interface UsthbMeshProps {
  w: number;
  h: number;
  d: number;
  status: AssetStatus;
  isBlueprint: boolean;
  emissive: string;
  emissiveIntensity: number;
  usthbVariant?: string;
}

const CONCRETE_LIGHT = "#d6d0c4";
const CONCRETE_WARM = "#c4bdb0";
const CONCRETE_DARK = "#8f897d";
const GLASS_DARK = "#171e29";
const ROOF_MEMBRANE = "#2a303b";

/**
 * Iconic Oscar Niemeyer brutalist trapezoidal concrete Auditorium with sloped roof,
 * cantilevered side buttresses, recessed vertical fins, and dark entry portals.
 */
export function UsthbAuditoriumMesh({
  w,
  h,
  d,
  isBlueprint,
  emissive,
  emissiveIntensity,
}: UsthbMeshProps) {
  const { shellGeo, roofGeo } = useMemo(() => {
    const hw = w * 0.5;
    const roofLeftX = -w * 0.39;
    const roofRightX = w * 0.34;
    const lowH = h * 0.52;
    const highH = h * 0.96;

    const shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(roofLeftX, lowH);
    shape.lineTo(roofRightX, highH);
    shape.lineTo(hw, 0);
    shape.closePath();

    const shell = new THREE.ExtrudeGeometry(shape, {
      depth: d * 0.88,
      bevelEnabled: false,
    });
    shell.translate(0, 0, -(d * 0.88) / 2);
    shell.computeVertexNormals();

    // Slightly cantilevered upper roof slab matching Photo 2 silhouette
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-hw - 0.6, 0);
    roofShape.lineTo(roofLeftX - 0.7, lowH + 0.75);
    roofShape.lineTo(roofRightX + 0.7, highH + 0.85);
    roofShape.lineTo(hw + 0.6, 0);
    roofShape.lineTo(hw - 0.9, 0);
    roofShape.lineTo(roofRightX + 0.1, highH - 0.55);
    roofShape.lineTo(roofLeftX + 0.1, lowH - 0.45);
    roofShape.lineTo(-hw + 0.9, 0);
    roofShape.closePath();

    const roof = new THREE.ExtrudeGeometry(roofShape, {
      depth: d * 0.94,
      bevelEnabled: false,
    });
    roof.translate(0, 0, -(d * 0.94) / 2);
    roof.computeVertexNormals();

    return { shellGeo: shell, roofGeo: roof };
  }, [w, h, d]);

  const finOffsets = [-0.28, -0.18, -0.09, 0, 0.09, 0.18, 0.27];

  return (
    <group>
      {/* Stepped concrete promenade plinth */}
      <mesh position={[0, 0.28, 0]} receiveShadow castShadow>
        <boxGeometry args={[w + 4, 0.56, d + 4]} />
        <meshStandardMaterial
          color="#cfc9bc"
          roughness={0.85}
          wireframe={isBlueprint}
        />
      </mesh>

      {/* Main brutalist sloped trapezoidal shell */}
      <mesh geometry={shellGeo} position={[0, 0.5, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          color={CONCRETE_WARM}
          roughness={0.78}
          wireframe={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>

      {/* Cantilevered roof & sloping buttress frame */}
      <mesh geometry={roofGeo} position={[0, 0.5, 0]} castShadow>
        <meshStandardMaterial
          color={CONCRETE_LIGHT}
          roughness={0.68}
          wireframe={isBlueprint}
        />
      </mesh>

      {/* Recessed vertical concrete structural fins facing Grand Lac (+Z & -Z) */}
      {finOffsets.map((rx, idx) => {
        const t = (rx + 0.34) / 0.68;
        const finH = h * (0.54 + 0.38 * Math.min(1, Math.max(0, t)));
        return (
          <group key={idx}>
            <mesh position={[w * rx, 0.5 + finH / 2, d * 0.46]} castShadow>
              <boxGeometry args={[1.15, finH, 1.5]} />
              <meshStandardMaterial
                color={CONCRETE_LIGHT}
                roughness={0.72}
                wireframe={isBlueprint}
              />
            </mesh>
            <mesh position={[w * rx, 0.5 + finH / 2, -d * 0.46]} castShadow>
              <boxGeometry args={[1.15, finH, 1.5]} />
              <meshStandardMaterial
                color={CONCRETE_LIGHT}
                roughness={0.72}
                wireframe={isBlueprint}
              />
            </mesh>
          </group>
        );
      })}

      {/* Dark recessed lobby entrance portals on pond facade (+Z) */}
      {[-w * 0.24, w * 0.21].map((px, idx) => (
        <mesh key={idx} position={[px, 2.0, d * 0.445]}>
          <boxGeometry args={[4.4, 3.0, 1.2]} />
          <meshStandardMaterial
            color="#0e131a"
            roughness={0.3}
            metalness={0.45}
            wireframe={isBlueprint}
          />
        </mesh>
      ))}

      {/* Glazed gallery annex on high East end */}
      <mesh position={[w * 0.43, 3.0, 0]} castShadow>
        <boxGeometry args={[4.2, 5.2, d * 0.66]} />
        <meshStandardMaterial
          color={GLASS_DARK}
          roughness={0.22}
          metalness={0.65}
          wireframe={isBlueprint}
        />
      </mesh>
    </group>
  );
}

/**
 * Multi-span curved elevated covered walkway "Le Serpent" on concrete pilotis
 * with rhythmic dark square window bays matching the SketchUp 3D reference.
 */
export function UsthbSerpentBridgeMesh({
  isBlueprint,
  emissive,
  emissiveIntensity,
}: UsthbMeshProps) {
  // Local waypoints centered around BUILD-0054 [-722.76, 0, 843.38]
  const waypoints = useMemo<[number, number][]>(
    () => [
      [-235, 88],
      [-118, 26],
      [0, 0],
      [112, 16],
      [228, 72],
    ],
    []
  );

  const spans = useMemo(
    () =>
      waypoints.slice(0, -1).map((a, idx) => {
        const b = waypoints[idx + 1];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const len = Math.hypot(dx, dz);
        const angle = Math.atan2(dx, dz);
        const cx = (a[0] + b[0]) / 2;
        const cz = (a[1] + b[1]) / 2;
        const bayCount = Math.max(8, Math.floor(len / 5.4));
        const pilotiCount = Math.max(4, Math.floor(len / 11.2));
        return { cx, cz, len, angle, bayCount, pilotiCount };
      }),
    [waypoints]
  );

  return (
    <group>
      {spans.map((span, idx) => (
        <group
          key={idx}
          position={[span.cx, 0, span.cz]}
          rotation={[0, span.angle, 0]}
        >
          {/* Ground pedestrian walkway underneath */}
          <mesh position={[0, 0.08, 0]} receiveShadow>
            <boxGeometry args={[6.4, 0.16, span.len + 2]} />
            <meshStandardMaterial
              color="#9ba4ae"
              roughness={0.85}
              wireframe={isBlueprint}
            />
          </mesh>

          {/* Elevated floor slab */}
          <mesh position={[0, 4.75, 0]} castShadow receiveShadow>
            <boxGeometry args={[7.8, 0.5, span.len + 2]} />
            <meshStandardMaterial
              color={CONCRETE_WARM}
              roughness={0.68}
              wireframe={isBlueprint}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>

          {/* Dark glazed gallery corridor core */}
          <mesh position={[0, 6.7, 0]} castShadow>
            <boxGeometry args={[6.5, 3.4, span.len + 0.6]} />
            <meshStandardMaterial
              color={GLASS_DARK}
              roughness={0.24}
              metalness={0.58}
              wireframe={isBlueprint}
            />
          </mesh>

          {/* Overhanging flat roof canopy */}
          <mesh position={[0, 8.65, 0]} castShadow receiveShadow>
            <boxGeometry args={[8.5, 0.55, span.len + 2.4]} />
            <meshStandardMaterial
              color={CONCRETE_LIGHT}
              roughness={0.62}
              wireframe={isBlueprint}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>

          {/* Rhythmic window-bay piers along both elevated gallery sides */}
          {Array.from({ length: span.bayCount + 1 }).map((_, bi) => {
            const lz = -span.len / 2 + (bi / span.bayCount) * span.len;
            return (
              <group key={bi}>
                <mesh position={[-3.42, 6.7, lz]} castShadow>
                  <boxGeometry args={[0.72, 3.4, 1.15]} />
                  <meshStandardMaterial
                    color={CONCRETE_WARM}
                    roughness={0.7}
                    wireframe={isBlueprint}
                  />
                </mesh>
                <mesh position={[3.42, 6.7, lz]} castShadow>
                  <boxGeometry args={[0.72, 3.4, 1.15]} />
                  <meshStandardMaterial
                    color={CONCRETE_WARM}
                    roughness={0.7}
                    wireframe={isBlueprint}
                  />
                </mesh>
              </group>
            );
          })}

          {/* Twin rows of square concrete pilotis supporting the passerelle */}
          {Array.from({ length: span.pilotiCount + 1 }).map((_, pi) => {
            const lz = -span.len / 2 + (pi / span.pilotiCount) * span.len;
            return (
              <group key={pi}>
                <mesh position={[-2.95, 2.25, lz]} castShadow receiveShadow>
                  <boxGeometry args={[0.62, 4.5, 0.62]} />
                  <meshStandardMaterial
                    color={CONCRETE_DARK}
                    roughness={0.78}
                    wireframe={isBlueprint}
                  />
                </mesh>
                <mesh position={[2.95, 2.25, lz]} castShadow receiveShadow>
                  <boxGeometry args={[0.62, 4.5, 0.62]} />
                  <meshStandardMaterial
                    color={CONCRETE_DARK}
                    roughness={0.78}
                    wireframe={isBlueprint}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}

      {/* Cylindrical stair & pivot nodes at each bend of Le Serpent */}
      {waypoints.map(([wx, wz], idx) => (
        <group key={idx} position={[wx, 0, wz]}>
          <mesh position={[0, 4.55, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[5.4, 5.4, 9.1, 16]} />
            <meshStandardMaterial
              color={CONCRETE_LIGHT}
              roughness={0.68}
              wireframe={isBlueprint}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          <mesh position={[0, 9.25, 0]}>
            <cylinderGeometry args={[5.8, 5.8, 0.45, 16]} />
            <meshStandardMaterial color={ROOF_MEMBRANE} roughness={0.75} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function OctagonalAmphiPod({
  position,
  radius = 6.2,
  height = 7.2,
  isBlueprint,
}: {
  position: [number, number, number];
  radius?: number;
  height?: number;
  isBlueprint: boolean;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]} receiveShadow>
        <cylinderGeometry args={[radius + 0.8, radius + 1.0, 0.5, 8]} />
        <meshStandardMaterial color={CONCRETE_DARK} roughness={0.8} wireframe={isBlueprint} />
      </mesh>
      <mesh position={[0, height * 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 0.96, height * 0.72, 8]} />
        <meshStandardMaterial color={CONCRETE_WARM} roughness={0.72} wireframe={isBlueprint} />
      </mesh>
      <mesh position={[0, height * 0.83, 0]}>
        <cylinderGeometry args={[radius * 0.92, radius * 0.92, height * 0.16, 8]} />
        <meshStandardMaterial color={GLASS_DARK} roughness={0.25} metalness={0.5} wireframe={isBlueprint} />
      </mesh>
      <mesh position={[0, height * 0.96, 0]} castShadow>
        <cylinderGeometry args={[radius * 1.04, radius * 1.04, 0.55, 8]} />
        <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.65} wireframe={isBlueprint} />
      </mesh>
    </group>
  );
}

function SingleTeachingBar({
  offset = [0, 0, 0],
  rotY = 0,
  w,
  h,
  d,
  isBlueprint,
  emissive,
  emissiveIntensity,
}: {
  offset?: [number, number, number];
  rotY?: number;
  w: number;
  h: number;
  d: number;
  isBlueprint: boolean;
  emissive: string;
  emissiveIntensity: number;
}) {
  const pilotiH = 2.8;
  const upperH = h - pilotiH - 0.7;
  const finCount = Math.max(6, Math.round(d / 6.2));
  const pilotiCount = Math.max(5, Math.round(d / 9.5));

  return (
    <group position={offset} rotation={[0, rotY, 0]}>
      {/* Ground plinth */}
      <mesh position={[0, 0.16, 0]} receiveShadow>
        <boxGeometry args={[w + 1.4, 0.32, d + 1.4]} />
        <meshStandardMaterial color="#3c424d" roughness={0.85} wireframe={isBlueprint} />
      </mesh>

      {/* Recessed ground piloti core */}
      <mesh position={[0, pilotiH / 2 + 0.16, 0]} castShadow>
        <boxGeometry args={[w * 0.68, pilotiH, d * 0.92]} />
        <meshStandardMaterial color="#1d2430" roughness={0.45} wireframe={isBlueprint} />
      </mesh>

      {/* Perimeter concrete piloti piers */}
      {Array.from({ length: pilotiCount + 1 }).map((_, idx) => {
        const pz = -d * 0.46 + (idx / pilotiCount) * (d * 0.92);
        return (
          <group key={idx}>
            <mesh position={[-w * 0.43, pilotiH / 2 + 0.16, pz]} castShadow>
              <boxGeometry args={[0.7, pilotiH, 0.7]} />
              <meshStandardMaterial color={CONCRETE_DARK} roughness={0.75} wireframe={isBlueprint} />
            </mesh>
            <mesh position={[w * 0.43, pilotiH / 2 + 0.16, pz]} castShadow>
              <boxGeometry args={[0.7, pilotiH, 0.7]} />
              <meshStandardMaterial color={CONCRETE_DARK} roughness={0.75} wireframe={isBlueprint} />
            </mesh>
          </group>
        );
      })}

      {/* Main brutalist upper teaching volume */}
      <mesh position={[0, pilotiH + upperH / 2 + 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, upperH, d]} />
        <meshStandardMaterial
          color={CONCRETE_LIGHT}
          roughness={0.62}
          wireframe={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>

      {/* Continuous horizontal recessed ribbon glazing */}
      {[0.28, 0.68].map((r, idx) => (
        <mesh key={idx} position={[0, pilotiH + upperH * r + 0.16, 0]}>
          <boxGeometry args={[w + 0.16, upperH * 0.24, d * 0.96]} />
          <meshStandardMaterial
            color={GLASS_DARK}
            roughness={0.22}
            metalness={0.6}
            wireframe={isBlueprint}
          />
        </mesh>
      ))}

      {/* Vertical concrete brise-soleil fins along the long elevations */}
      {Array.from({ length: finCount + 1 }).map((_, idx) => {
        const fz = -d * 0.48 + (idx / finCount) * (d * 0.96);
        return (
          <mesh key={idx} position={[0, pilotiH + upperH / 2 + 0.16, fz]} castShadow>
            <boxGeometry args={[w + 0.55, upperH + 0.2, 0.42]} />
            <meshStandardMaterial color={CONCRETE_WARM} roughness={0.72} wireframe={isBlueprint} />
          </mesh>
        );
      })}

      {/* Roof membrane & concrete parapet */}
      <mesh position={[0, h - 0.35, 0]} castShadow>
        <boxGeometry args={[w + 0.5, 0.55, d + 0.5]} />
        <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.6} wireframe={isBlueprint} />
      </mesh>
      <mesh position={[0, h - 0.03, 0]}>
        <boxGeometry args={[w * 0.78, 0.14, d * 0.92]} />
        <meshStandardMaterial color={ROOF_MEMBRANE} roughness={0.88} wireframe={isBlueprint} />
      </mesh>
    </group>
  );
}

/**
 * Radial teaching bar complexes + skybridges + octagonal amphitheater pods
 * matching the SketchUp & aerial views of USTHB.
 */
export function UsthbTeachingBarMesh({
  w,
  h,
  d,
  isBlueprint,
  emissive,
  emissiveIntensity,
  usthbVariant,
}: UsthbMeshProps) {
  if (usthbVariant === "bloc_a") {
    return (
      <group>
        <SingleTeachingBar
          w={w}
          h={h}
          d={d}
          isBlueprint={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
        {/* Clustered Amphis A-E & F-K along the northern/western flank */}
        <OctagonalAmphiPod position={[-14, 0, -34]} radius={6.4} height={7.4} isBlueprint={isBlueprint} />
        <OctagonalAmphiPod position={[-14, 0, -18]} radius={6.4} height={7.4} isBlueprint={isBlueprint} />
        <OctagonalAmphiPod position={[14, 0, -26]} radius={6.2} height={7.2} isBlueprint={isBlueprint} />
      </group>
    );
  }

  if (usthbVariant === "bloc_b") {
    return (
      <group>
        <SingleTeachingBar
          w={w}
          h={h}
          d={d}
          isBlueprint={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
        {/* Amphis T, U, V clustered at southern tip */}
        <OctagonalAmphiPod position={[-14, 0, 14]} radius={6.2} height={7.2} isBlueprint={isBlueprint} />
        <OctagonalAmphiPod position={[14, 0, 10]} radius={6.2} height={7.2} isBlueprint={isBlueprint} />
        <OctagonalAmphiPod position={[12, 0, 28]} radius={6.2} height={7.2} isBlueprint={isBlueprint} />
      </group>
    );
  }

  if (usthbVariant === "fei_east") {
    return (
      <group>
        <SingleTeachingBar
          offset={[-11.5, 0, 0]}
          w={14}
          h={h}
          d={d}
          isBlueprint={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
        <SingleTeachingBar
          offset={[11.5, 0, 6]}
          w={14}
          h={h}
          d={d * 0.92}
          isBlueprint={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
        {/* Covered skybridge linking the twin parallel bars */}
        <mesh position={[0, 6.2, -10]} castShadow>
          <boxGeometry args={[14, 3.2, 5.2]} />
          <meshStandardMaterial color={CONCRETE_WARM} roughness={0.65} wireframe={isBlueprint} />
        </mesh>
        {/* Amphis M, N, O clustered on the inner court */}
        <OctagonalAmphiPod position={[-25, 0, 20]} radius={6.0} height={7.2} isBlueprint={isBlueprint} />
        <OctagonalAmphiPod position={[-23, 0, 36]} radius={6.0} height={7.2} isBlueprint={isBlueprint} />
        <OctagonalAmphiPod position={[0, 0, 38]} radius={5.8} height={7.0} isBlueprint={isBlueprint} />
      </group>
    );
  }

  if (usthbVariant === "west_wing") {
    return (
      <group>
        <SingleTeachingBar
          offset={[-15, 0, 0]}
          w={15}
          h={h}
          d={d}
          isBlueprint={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
        <SingleTeachingBar
          offset={[15, 0, -6]}
          w={15}
          h={h}
          d={d * 0.92}
          isBlueprint={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
        {/* Skybridge linking the parallel western wing bars */}
        <mesh position={[0, 6.2, 4]} castShadow>
          <boxGeometry args={[18, 3.2, 5.2]} />
          <meshStandardMaterial color={CONCRETE_WARM} roughness={0.65} wireframe={isBlueprint} />
        </mesh>
        <OctagonalAmphiPod position={[29, 0, -24]} radius={6.2} height={7.2} isBlueprint={isBlueprint} />
      </group>
    );
  }

  return (
    <SingleTeachingBar
      w={w}
      h={h}
      d={d}
      isBlueprint={isBlueprint}
      emissive={emissive}
      emissiveIntensity={emissiveIntensity}
    />
  );
}

/**
 * Iconic hollow cylindrical ring building ("Bâtiment Circulaire") seen in aerial & SketchUp views.
 */
export function UsthbCircularDrumMesh({
  w,
  h,
  isBlueprint,
  emissive,
  emissiveIntensity,
}: UsthbMeshProps) {
  const outerR = w * 0.5;
  const innerR = outerR * 0.48;

  const { drumGeo, rimGeo } = useMemo(() => {
    const ring = new THREE.Shape();
    ring.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    ring.holes.push(hole);

    const drum = new THREE.ExtrudeGeometry(ring, {
      depth: h - 1.2,
      bevelEnabled: false,
      curveSegments: 32,
    });
    drum.rotateX(-Math.PI / 2);
    drum.computeVertexNormals();

    const roofShape = new THREE.Shape();
    roofShape.absarc(0, 0, outerR + 0.5, 0, Math.PI * 2, false);
    const roofHole = new THREE.Path();
    roofHole.absarc(0, 0, innerR - 0.3, 0, Math.PI * 2, true);
    roofShape.holes.push(roofHole);

    const rim = new THREE.ExtrudeGeometry(roofShape, {
      depth: 0.75,
      bevelEnabled: false,
      curveSegments: 32,
    });
    rim.rotateX(-Math.PI / 2);
    rim.computeVertexNormals();

    return { drumGeo: drum, rimGeo: rim };
  }, [outerR, innerR, h]);

  return (
    <group>
      {/* Circular plaza apron */}
      <mesh position={[0, 0.14, 0]} receiveShadow>
        <cylinderGeometry args={[outerR + 2.5, outerR + 2.8, 0.28, 32]} />
        <meshStandardMaterial color="#8f97a3" roughness={0.85} wireframe={isBlueprint} />
      </mesh>
      {/* Inner grass courtyard */}
      <mesh position={[0, 0.29, 0]} receiveShadow>
        <cylinderGeometry args={[innerR - 0.1, innerR - 0.1, 0.06, 28]} />
        <meshStandardMaterial color="#2b4b3f" roughness={0.95} wireframe={isBlueprint} />
      </mesh>
      {/* Ring facade */}
      <mesh geometry={drumGeo} position={[0, 0.28, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          color="#ddd6c7"
          roughness={0.62}
          wireframe={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {/* Dark upper clerestory glazing ring */}
      <mesh position={[0, h - 1.7, 0]}>
        <cylinderGeometry args={[outerR + 0.12, outerR + 0.12, 1.5, 32, 1, true]} />
        <meshStandardMaterial color={GLASS_DARK} roughness={0.2} metalness={0.55} wireframe={isBlueprint} />
      </mesh>
      {/* Roof parapet ring */}
      <mesh geometry={rimGeo} position={[0, h - 0.9, 0]} castShadow>
        <meshStandardMaterial color={ROOF_MEMBRANE} roughness={0.78} wireframe={isBlueprint} />
      </mesh>
    </group>
  );
}

/**
 * Tall cylindrical campus Water Tower ("Château d'Eau USTHB") on a concrete plinth.
 */
export function UsthbWaterTowerMesh({
  w,
  h,
  isBlueprint,
  emissive,
  emissiveIntensity,
}: UsthbMeshProps) {
  const radius = Math.max(3.6, w * 0.34);
  return (
    <group>
      {/* Square paved monument plinth */}
      <mesh position={[0, 0.35, 0]} receiveShadow castShadow>
        <boxGeometry args={[w, 0.7, w]} />
        <meshStandardMaterial color={CONCRETE_DARK} roughness={0.82} wireframe={isBlueprint} />
      </mesh>
      {/* Collar base */}
      <mesh position={[0, 1.4, 0]} castShadow>
        <cylinderGeometry args={[radius * 1.18, radius * 1.25, 1.6, 20]} />
        <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.65} wireframe={isBlueprint} />
      </mesh>
      {/* Tall cylindrical tower shaft */}
      <mesh position={[0, h * 0.5 + 0.7, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 1.03, h - 1.2, 24]} />
        <meshStandardMaterial
          color="#a8bed1"
          roughness={0.42}
          metalness={0.18}
          wireframe={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {/* Crown ring & beacon */}
      <mesh position={[0, h + 0.25, 0]} castShadow>
        <cylinderGeometry args={[radius * 1.08, radius * 1.08, 1.0, 24]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} wireframe={isBlueprint} />
      </mesh>
      <mesh position={[0, h + 0.9, 0]}>
        <sphereGeometry args={[0.48, 10, 10]} />
        <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.1} />
      </mesh>
    </group>
  );
}

/**
 * Square Central Library ("Bibliothèque Universitaire Centrale") with perimeter
 * concrete brise-soleil blades and cantilevered flat roof.
 */
export function UsthbLibraryMesh({
  w,
  h,
  d,
  isBlueprint,
  emissive,
  emissiveIntensity,
}: UsthbMeshProps) {
  const finCount = 11;
  return (
    <group>
      {/* Broad stepped podium */}
      <mesh position={[0, 0.4, 0]} receiveShadow castShadow>
        <boxGeometry args={[w + 5, 0.8, d + 5]} />
        <meshStandardMaterial color={CONCRETE_DARK} roughness={0.84} wireframe={isBlueprint} />
      </mesh>

      {/* Glazed reading hall body */}
      <mesh position={[0, h * 0.48 + 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.88, h * 0.86, d * 0.88]} />
        <meshStandardMaterial
          color={GLASS_DARK}
          roughness={0.2}
          metalness={0.62}
          wireframe={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>

      {/* Perimeter brise-soleil columns around all 4 facades */}
      {Array.from({ length: finCount }).map((_, idx) => {
        const t = -0.46 + (idx / (finCount - 1)) * 0.92;
        return (
          <group key={idx}>
            <mesh position={[w * t, h * 0.48 + 0.4, d * 0.47]} castShadow>
              <boxGeometry args={[0.75, h * 0.88, 1.3]} />
              <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.65} wireframe={isBlueprint} />
            </mesh>
            <mesh position={[w * t, h * 0.48 + 0.4, -d * 0.47]} castShadow>
              <boxGeometry args={[0.75, h * 0.88, 1.3]} />
              <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.65} wireframe={isBlueprint} />
            </mesh>
            <mesh position={[w * 0.47, h * 0.48 + 0.4, d * t]} castShadow>
              <boxGeometry args={[1.3, h * 0.88, 0.75]} />
              <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.65} wireframe={isBlueprint} />
            </mesh>
            <mesh position={[-w * 0.47, h * 0.48 + 0.4, d * t]} castShadow>
              <boxGeometry args={[1.3, h * 0.88, 0.75]} />
              <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.65} wireframe={isBlueprint} />
            </mesh>
          </group>
        );
      })}

      {/* Cantilevered overhanging roof cornice */}
      <mesh position={[0, h - 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 1.1, d]} />
        <meshStandardMaterial
          color={CONCRETE_LIGHT}
          roughness={0.58}
          wireframe={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {/* Central skylight atrium cap */}
      <mesh position={[0, h + 0.45, 0]}>
        <boxGeometry args={[w * 0.34, 0.7, d * 0.34]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.22} metalness={0.5} wireframe={isBlueprint} />
      </mesh>
    </group>
  );
}

/**
 * Large square hollow-courtyard complex (FGC / FGMGP / Grand Patio visible in Photo 1).
 */
export function UsthbPatioComplexMesh({
  w,
  h,
  d,
  isBlueprint,
  emissive,
  emissiveIntensity,
}: UsthbMeshProps) {
  const { bodyGeo, roofGeo } = useMemo(() => {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const patioR = Math.min(w, d) * 0.23;

    const outer = new THREE.Shape();
    outer.moveTo(-hw, -hd);
    outer.lineTo(hw, -hd);
    outer.lineTo(hw, hd);
    outer.lineTo(-hw, hd);
    outer.closePath();

    const hole = new THREE.Path();
    hole.absarc(0, 0, patioR, 0, Math.PI * 2, true);
    outer.holes.push(hole);

    const body = new THREE.ExtrudeGeometry(outer, {
      depth: h - 1.2,
      bevelEnabled: false,
      curveSegments: 24,
    });
    body.rotateX(-Math.PI / 2);
    body.computeVertexNormals();

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-hw - 0.6, -hd - 0.6);
    roofShape.lineTo(hw + 0.6, -hd - 0.6);
    roofShape.lineTo(hw + 0.6, hd + 0.6);
    roofShape.lineTo(-hw - 0.6, hd + 0.6);
    roofShape.closePath();
    const roofHole = new THREE.Path();
    roofHole.absarc(0, 0, patioR - 0.4, 0, Math.PI * 2, true);
    roofShape.holes.push(roofHole);

    const roof = new THREE.ExtrudeGeometry(roofShape, {
      depth: 0.7,
      bevelEnabled: false,
      curveSegments: 24,
    });
    roof.rotateX(-Math.PI / 2);
    roof.computeVertexNormals();

    return { bodyGeo: body, roofGeo: roof };
  }, [w, h, d]);

  return (
    <group>
      {/* Inner courtyard grass circle */}
      <mesh position={[0, 0.16, 0]} receiveShadow>
        <cylinderGeometry args={[Math.min(w, d) * 0.24, Math.min(w, d) * 0.24, 0.2, 24]} />
        <meshStandardMaterial color="#2a483d" roughness={0.95} wireframe={isBlueprint} />
      </mesh>
      <mesh geometry={bodyGeo} position={[0, 0.2, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          color={CONCRETE_WARM}
          roughness={0.68}
          wireframe={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      <mesh geometry={roofGeo} position={[0, h - 0.9, 0]} castShadow>
        <meshStandardMaterial color={ROOF_MEMBRANE} roughness={0.75} wireframe={isBlueprint} />
      </mesh>
    </group>
  );
}

/**
 * Rectorat & Administration Centrale with the adjacent arched concrete arcade visible in Photo 1.
 */
export function UsthbRectoratMesh({
  w,
  h,
  d,
  isBlueprint,
  emissive,
  emissiveIntensity,
}: UsthbMeshProps) {
  return (
    <group>
      <SingleTeachingBar
        offset={[0, 0, -d * 0.14]}
        w={d * 0.56}
        h={h}
        d={w}
        rotY={Math.PI / 2}
        isBlueprint={isBlueprint}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
      {/* Arched gallery pavilion flanking the Rectorat plaza (Photo 1 right) */}
      <group position={[0, 0, d * 0.34]}>
        <mesh position={[0, 5.4, 0]} castShadow>
          <boxGeometry args={[w * 0.86, 1.2, 11]} />
          <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.65} wireframe={isBlueprint} />
        </mesh>
        {[-0.36, -0.22, -0.07, 0.07, 0.22, 0.36].map((rx, idx) => (
          <mesh key={idx} position={[w * rx, 2.5, 0]} castShadow>
            <boxGeometry args={[1.4, 5.0, 10]} />
            <meshStandardMaterial color={CONCRETE_DARK} roughness={0.76} wireframe={isBlueprint} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/**
 * Faculté wing (Physique, Chimie, Biologie, Mathématiques) with dual-wing courtyard layout.
 */
export function UsthbFacultyWingMesh({
  w,
  h,
  d,
  isBlueprint,
  emissive,
  emissiveIntensity,
}: UsthbMeshProps) {
  return (
    <group>
      <SingleTeachingBar
        offset={[0, 0, -d * 0.26]}
        rotY={Math.PI / 2}
        w={d * 0.42}
        h={h}
        d={w}
        isBlueprint={isBlueprint}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
      <SingleTeachingBar
        offset={[0, 0, d * 0.26]}
        rotY={Math.PI / 2}
        w={d * 0.42}
        h={h * 0.88}
        d={w * 0.9}
        isBlueprint={isBlueprint}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
      {/* Central connecting link */}
      <mesh position={[-w * 0.24, h * 0.42, 0]} castShadow>
        <boxGeometry args={[12, h * 0.84, d * 0.35]} />
        <meshStandardMaterial color={CONCRETE_WARM} roughness={0.68} wireframe={isBlueprint} />
      </mesh>
    </group>
  );
}

/**
 * Stade Salah Djebaïli (Terrain de Football) with pitch markings and concrete grandstand.
 */
export function UsthbStadiumMesh({
  w,
  d,
  isBlueprint,
  emissive,
  emissiveIntensity,
}: UsthbMeshProps) {
  return (
    <group>
      {/* Stadium outer surround */}
      <mesh position={[0, 0.16, 0]} receiveShadow>
        <boxGeometry args={[w, 0.32, d]} />
        <meshStandardMaterial color="#3c444f" roughness={0.9} wireframe={isBlueprint} />
      </mesh>
      {/* Turf field */}
      <mesh position={[0, 0.34, 0]} receiveShadow>
        <boxGeometry args={[w * 0.86, 0.1, d * 0.78]} />
        <meshStandardMaterial
          color="#1f634c"
          roughness={0.9}
          wireframe={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {/* Crisp white pitch markings */}
      <mesh position={[0, 0.41, 0]}>
        <boxGeometry args={[0.45, 0.04, d * 0.75]} />
        <meshStandardMaterial color="#ecf4f7" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.41, 0]}>
        <ringGeometry args={[8.5, 9.0, 28]} />
        <meshBasicMaterial color="#ecf4f7" />
      </mesh>
      {[-1, 1].map((sgn) => (
        <mesh key={sgn} position={[sgn * w * 0.39, 0.41, 0]}>
          <boxGeometry args={[0.45, 0.04, d * 0.75]} />
          <meshStandardMaterial color="#ecf4f7" />
        </mesh>
      ))}
      {/* North concrete grandstand */}
      <mesh position={[0, 2.6, -d * 0.44]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.78, 5.2, 8.5]} />
        <meshStandardMaterial color={CONCRETE_WARM} roughness={0.75} wireframe={isBlueprint} />
      </mesh>
      <mesh position={[0, 5.4, -d * 0.43]} castShadow>
        <boxGeometry args={[w * 0.8, 0.5, 10.5]} />
        <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.6} wireframe={isBlueprint} />
      </mesh>
    </group>
  );
}

/**
 * Salle Omnisport USTHB ribbed concrete athletic hall.
 */
export function UsthbSportsHallMesh({
  w,
  h,
  d,
  isBlueprint,
  emissive,
  emissiveIntensity,
}: UsthbMeshProps) {
  return (
    <group>
      <mesh position={[0, h * 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h * 0.84, d]} />
        <meshStandardMaterial
          color={CONCRETE_WARM}
          roughness={0.68}
          wireframe={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {/* Curved vault roof crown */}
      <mesh position={[0, h * 0.88, 0]} castShadow>
        <boxGeometry args={[w * 0.94, h * 0.18, d * 0.88]} />
        <meshStandardMaterial color="#3c4654" roughness={0.55} wireframe={isBlueprint} />
      </mesh>
      {[-0.36, -0.18, 0, 0.18, 0.36].map((rx, idx) => (
        <mesh key={idx} position={[w * rx, h * 0.48, 0]} castShadow>
          <boxGeometry args={[1.2, h * 0.94, d + 1.2]} />
          <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.65} wireframe={isBlueprint} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Monumental Central Campus Esplanade & Niemeyer Concrete Arch Totem (BUILD-0046).
 */
export function UsthbEsplanadeMesh({
  isBlueprint,
  emissive,
  emissiveIntensity,
}: UsthbMeshProps) {
  return (
    <group>
      {/* Central ceremonial paved plaza pad */}
      <mesh position={[0, 0.16, 0]} receiveShadow>
        <boxGeometry args={[32, 0.24, 52]} />
        <meshStandardMaterial
          color="#b8bec6"
          roughness={0.85}
          wireframe={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {/* Sculptural Niemeyer concrete twin-fin campus portal monument */}
      {[-5.5, 5.5].map((px, idx) => (
        <mesh key={idx} position={[px, 5.2, 0]} castShadow>
          <boxGeometry args={[1.6, 10.4, 3.2]} />
          <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.55} wireframe={isBlueprint} />
        </mesh>
      ))}
      <mesh position={[0, 10.6, 0]} castShadow>
        <boxGeometry args={[16, 1.3, 4.2]} />
        <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.52} wireframe={isBlueprint} />
      </mesh>
    </group>
  );
}
