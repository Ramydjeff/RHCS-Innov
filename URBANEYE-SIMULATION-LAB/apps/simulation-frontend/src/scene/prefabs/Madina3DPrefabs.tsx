import * as THREE from "three";

type ClipProps = { clippingPlanes?: THREE.Plane[] };

export function DetailedCar3D({
  position,
  color = "#ecf4f7",
  rotationY = 0,
  clippingPlanes,
}: {
  position: [number, number, number];
  color?: string;
  rotationY?: number;
  clippingPlanes?: THREE.Plane[];
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 4 dark tires + alloy hubs */}
      {[
        [-1.12, -0.84],
        [1.12, -0.84],
        [-1.12, 0.84],
        [1.12, 0.84],
      ].map(([wx, wz], i) => (
        <group key={i} position={[wx, 0.3, wz]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.3, 0.3, 0.22, 12]} />
            <meshStandardMaterial color="#18181b" roughness={0.9} clippingPlanes={clippingPlanes} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.16, 0.16, 0.24, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.3} clippingPlanes={clippingPlanes} />
          </mesh>
        </group>
      ))}
      {/* Lower body & bumpers */}
      <mesh position={[0, 0.52, 0]}>
        <boxGeometry args={[3.75, 0.56, 1.72]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.2} clippingPlanes={clippingPlanes} />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <boxGeometry args={[3.86, 0.18, 1.76]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} clippingPlanes={clippingPlanes} />
      </mesh>
      {/* Glass cabin + roof cap */}
      <mesh position={[-0.2, 0.98, 0]}>
        <boxGeometry args={[2.0, 0.44, 1.48]} />
        <meshStandardMaterial color="#0f172a" roughness={0.12} metalness={0.65} clippingPlanes={clippingPlanes} />
      </mesh>
      <mesh position={[-0.22, 1.21, 0]}>
        <boxGeometry args={[1.65, 0.08, 1.42]} />
        <meshStandardMaterial color={color} roughness={0.35} clippingPlanes={clippingPlanes} />
      </mesh>
      {/* Headlights (front +X) & taillights (rear -X) */}
      {[-0.58, 0.58].map((lz, i) => (
        <group key={i}>
          <mesh position={[1.89, 0.54, lz]}>
            <boxGeometry args={[0.06, 0.16, 0.32]} />
            <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={0.9} clippingPlanes={clippingPlanes} />
          </mesh>
          <mesh position={[-1.89, 0.54, lz]}>
            <boxGeometry args={[0.06, 0.16, 0.32]} />
            <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.8} clippingPlanes={clippingPlanes} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function DetailedBus3D({
  position,
  rotationY = 0,
  clippingPlanes,
}: {
  position: [number, number, number];
  rotationY?: number;
  clippingPlanes?: THREE.Plane[];
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 4 heavy transit wheels */}
      {[
        [-1.95, -1.0],
        [1.95, -1.0],
        [-1.95, 1.0],
        [1.95, 1.0],
      ].map(([wx, wz], i) => (
        <group key={i} position={[wx, 0.38, wz]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.38, 0.38, 0.26, 12]} />
            <meshStandardMaterial color="#18181b" roughness={0.9} clippingPlanes={clippingPlanes} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.2, 0.2, 0.28, 10]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.5} clippingPlanes={clippingPlanes} />
          </mesh>
        </group>
      ))}
      {/* Main transit body (Burgundy lower + clean off-white upper) */}
      <mesh position={[0, 0.85, 0]}>
        <boxGeometry args={[6.6, 0.92, 2.08]} />
        <meshStandardMaterial color="#910029" roughness={0.4} clippingPlanes={clippingPlanes} />
      </mesh>
      <mesh position={[0, 1.82, 0]}>
        <boxGeometry args={[6.55, 1.02, 2.04]} />
        <meshStandardMaterial color="#ecf4f7" roughness={0.4} clippingPlanes={clippingPlanes} />
      </mesh>
      {/* Tinted panoramic side & front windows band */}
      <mesh position={[0.15, 1.76, 0]}>
        <boxGeometry args={[6.4, 0.68, 2.07]} />
        <meshStandardMaterial color="#0f172a" roughness={0.15} metalness={0.65} clippingPlanes={clippingPlanes} />
      </mesh>
      {/* Front windshield & LED destination sign (-X direction) */}
      <mesh position={[-3.29, 1.72, 0]}>
        <boxGeometry args={[0.06, 0.86, 1.82]} />
        <meshStandardMaterial color="#1e293b" roughness={0.12} metalness={0.7} clippingPlanes={clippingPlanes} />
      </mesh>
      <mesh position={[-3.29, 2.22, 0]}>
        <boxGeometry args={[0.08, 0.16, 1.2]} />
        <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.8} clippingPlanes={clippingPlanes} />
      </mesh>
      {/* Headlights */}
      {[-0.72, 0.72].map((lz, i) => (
        <mesh key={i} position={[-3.31, 0.66, lz]}>
          <boxGeometry args={[0.06, 0.18, 0.3]} />
          <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={0.9} clippingPlanes={clippingPlanes} />
        </mesh>
      ))}
      {/* Roof AC unit */}
      <mesh position={[0.4, 2.43, 0]}>
        <boxGeometry args={[2.2, 0.22, 1.3]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.5} clippingPlanes={clippingPlanes} />
      </mesh>
    </group>
  );
}

export function DetailedTree3D({
  position,
  scale = 1,
  clippingPlanes,
}: {
  position: [number, number, number];
  scale?: number;
  clippingPlanes?: THREE.Plane[];
}) {
  return (
    <group position={position} scale={scale}>
      {/* Tree pit curb */}
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[1.3, 0.08, 1.3]} />
        <meshStandardMaterial color="#475569" roughness={0.9} clippingPlanes={clippingPlanes} />
      </mesh>
      {/* Trunk */}
      <mesh position={[0, 1.05, 0]}>
        <cylinderGeometry args={[0.16, 0.24, 2.0, 7]} />
        <meshStandardMaterial color="#6b4423" roughness={0.9} clippingPlanes={clippingPlanes} />
      </mesh>
      {/* Multi-layered sculptural low-poly foliage */}
      <mesh position={[0, 2.55, 0]}>
        <dodecahedronGeometry args={[1.25, 0]} />
        <meshStandardMaterial color="#15803d" roughness={0.82} clippingPlanes={clippingPlanes} />
      </mesh>
      <mesh position={[0.35, 3.25, 0.2]}>
        <dodecahedronGeometry args={[0.88, 0]} />
        <meshStandardMaterial color="#22c55e" roughness={0.8} clippingPlanes={clippingPlanes} />
      </mesh>
      <mesh position={[-0.3, 3.1, -0.25]}>
        <dodecahedronGeometry args={[0.78, 0]} />
        <meshStandardMaterial color="#16a34a" roughness={0.8} clippingPlanes={clippingPlanes} />
      </mesh>
    </group>
  );
}

export function DetailedSchool3D({
  position,
  clippingPlanes,
}: {
  position: [number, number, number];
} & ClipProps) {
  return (
    <group position={position}>
      {/* Stone plinth foundation */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[15.6, 0.4, 7.6]} />
        <meshStandardMaterial color="#64748b" roughness={0.85} clippingPlanes={clippingPlanes} />
      </mesh>
      {/* Main creamy stone architectural body */}
      <mesh position={[0, 2.7, 0]}>
        <boxGeometry args={[15.0, 4.6, 7.0]} />
        <meshStandardMaterial color="#f5efe6" roughness={0.65} clippingPlanes={clippingPlanes} />
      </mesh>
      {/* Warm ochre wing bands */}
      <mesh position={[-5.4, 2.7, 0.05]}>
        <boxGeometry args={[4.4, 4.64, 7.05]} />
        <meshStandardMaterial color="#d97706" roughness={0.68} clippingPlanes={clippingPlanes} />
      </mesh>
      <mesh position={[5.4, 2.7, 0.05]}>
        <boxGeometry args={[4.4, 4.64, 7.05]} />
        <meshStandardMaterial color="#d97706" roughness={0.68} clippingPlanes={clippingPlanes} />
      </mesh>
      {/* Dark slate roof parapet & skylight */}
      <mesh position={[0, 5.15, 0]}>
        <boxGeometry args={[15.4, 0.34, 7.4]} />
        <meshStandardMaterial color="#393f4b" roughness={0.6} clippingPlanes={clippingPlanes} />
      </mesh>
      <mesh position={[0, 5.5, 0]}>
        <boxGeometry args={[6.2, 0.4, 3.2]} />
        <meshStandardMaterial color="#910029" roughness={0.5} clippingPlanes={clippingPlanes} />
      </mesh>
      {/* Two rows of recessed classroom windows on front (+Z) facade */}
      {[-5.6, -4.1, 4.1, 5.6].map((wx) => (
        <group key={wx}>
          <mesh position={[wx, 1.85, 3.55]}>
            <boxGeometry args={[1.05, 1.15, 0.1]} />
            <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.5} clippingPlanes={clippingPlanes} />
          </mesh>
          <mesh position={[wx, 3.7, 3.55]}>
            <boxGeometry args={[1.05, 1.15, 0.1]} />
            <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.5} clippingPlanes={clippingPlanes} />
          </mesh>
        </group>
      ))}
      {/* Entrance portico canopy + burgundy columns + glazed doors */}
      <mesh position={[0, 1.5, 3.55]}>
        <boxGeometry args={[3.0, 2.5, 0.14]} />
        <meshStandardMaterial color="#0f172a" roughness={0.18} metalness={0.6} clippingPlanes={clippingPlanes} />
      </mesh>
      <mesh position={[0, 2.95, 4.1]}>
        <boxGeometry args={[4.4, 0.26, 1.6]} />
        <meshStandardMaterial color="#910029" roughness={0.45} clippingPlanes={clippingPlanes} />
      </mesh>
      {[-1.9, 1.9].map((cx) => (
        <mesh key={cx} position={[cx, 1.5, 4.7]}>
          <cylinderGeometry args={[0.14, 0.16, 2.8, 8]} />
          <meshStandardMaterial color="#ecf4f7" roughness={0.4} clippingPlanes={clippingPlanes} />
        </mesh>
      ))}
      {/* Entrance steps */}
      <mesh position={[0, 0.14, 4.2]}>
        <boxGeometry args={[4.2, 0.28, 1.4]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.8} clippingPlanes={clippingPlanes} />
      </mesh>
      {/* Protective pedestrian barrier rail in front of school */}
      {[-4.2, -3.0, 3.0, 4.2].map((px) => (
        <mesh key={px} position={[px, 0.5, 6.2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.9, 6]} />
          <meshStandardMaterial color="#facc15" roughness={0.4} clippingPlanes={clippingPlanes} />
        </mesh>
      ))}
    </group>
  );
}

export function DetailedPerson3D({
  position,
  shirtHex,
  bagHex,
  isChild = false,
  isWheelchair = false,
  clippingPlanes,
}: {
  position: [number, number, number];
  shirtHex: string;
  bagHex?: string;
  isChild?: boolean;
  isWheelchair?: boolean;
  clippingPlanes?: THREE.Plane[];
}) {
  if (isWheelchair) {
    return (
      <group position={position}>
        {/* Two wheelchair side wheels */}
        {[-0.36, 0.36].map((wx, i) => (
          <mesh key={i} position={[wx, 0.34, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.32, 0.32, 0.08, 12]} />
            <meshStandardMaterial color="#18181b" roughness={0.7} clippingPlanes={clippingPlanes} />
          </mesh>
        ))}
        {/* Seat & backrest */}
        <mesh position={[0, 0.44, 0]}>
          <boxGeometry args={[0.56, 0.12, 0.54]} />
          <meshStandardMaterial color="#334155" clippingPlanes={clippingPlanes} />
        </mesh>
        <mesh position={[0, 0.72, -0.24]}>
          <boxGeometry args={[0.56, 0.5, 0.08]} />
          <meshStandardMaterial color="#334155" clippingPlanes={clippingPlanes} />
        </mesh>
        {/* Seated citizen */}
        <mesh position={[0, 0.78, 0.02]}>
          <boxGeometry args={[0.4, 0.5, 0.32]} />
          <meshStandardMaterial color={shirtHex} clippingPlanes={clippingPlanes} />
        </mesh>
        <mesh position={[0, 1.18, 0.04]}>
          <sphereGeometry args={[0.17, 10, 10]} />
          <meshStandardMaterial color="#fed7aa" clippingPlanes={clippingPlanes} />
        </mesh>
      </group>
    );
  }

  const s = isChild ? 0.76 : 1.0;
  return (
    <group position={position} scale={s}>
      {/* Left & right legs */}
      {[-0.1, 0.1].map((lx, i) => (
        <mesh key={i} position={[lx, 0.34, 0]}>
          <boxGeometry args={[0.14, 0.68, 0.16]} />
          <meshStandardMaterial color="#1e293b" clippingPlanes={clippingPlanes} />
        </mesh>
      ))}
      {/* Torso + arms */}
      <mesh position={[0, 0.94, 0]}>
        <boxGeometry args={[0.42, 0.56, 0.28]} />
        <meshStandardMaterial color={shirtHex} clippingPlanes={clippingPlanes} />
      </mesh>
      {[-0.27, 0.27].map((ax, i) => (
        <mesh key={i} position={[ax, 0.9, 0]}>
          <boxGeometry args={[0.1, 0.46, 0.12]} />
          <meshStandardMaterial color={shirtHex} clippingPlanes={clippingPlanes} />
        </mesh>
      ))}
      {/* School backpack (cartable) */}
      {bagHex && (
        <mesh position={[0, 0.96, -0.2]}>
          <boxGeometry args={[0.32, 0.42, 0.16]} />
          <meshStandardMaterial color={bagHex} clippingPlanes={clippingPlanes} />
        </mesh>
      )}
      {/* Head */}
      <mesh position={[0, 1.38, 0]}>
        <sphereGeometry args={[0.17, 10, 10]} />
        <meshStandardMaterial color="#fed7aa" clippingPlanes={clippingPlanes} />
      </mesh>
      <mesh position={[0, 1.46, -0.02]}>
        <sphereGeometry args={[0.16, 8, 8]} />
        <meshStandardMaterial color="#1e293b" clippingPlanes={clippingPlanes} />
      </mesh>
    </group>
  );
}

export function DetailedSpeedbump3D({
  position,
  lengthZ,
  normed,
  rotationY = 0,
  clippingPlanes,
}: {
  position: [number, number, number];
  lengthZ: number;
  normed: boolean;
  rotationY?: number;
  clippingPlanes?: THREE.Plane[];
}) {
  if (!normed) {
    return (
      <group position={position} rotation={[0, rotationY, 0]}>
        <mesh position={[0, 0.24, 0]}>
          <boxGeometry args={[1.65, 0.48, lengthZ]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.95} clippingPlanes={clippingPlanes} />
        </mesh>
        <mesh position={[0, 0.48, 0]}>
          <boxGeometry args={[0.85, 0.14, lengthZ * 0.94]} />
          <meshStandardMaterial color="#57534e" roughness={0.95} clippingPlanes={clippingPlanes} />
        </mesh>
      </group>
    );
  }

  const segCount = 6;
  const segLen = lengthZ / segCount;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {Array.from({ length: segCount }).map((_, i) => {
        const cz = -lengthZ / 2 + segLen * (i + 0.5);
        const col = i % 2 === 0 ? "#facc15" : "#18181b";
        return (
          <mesh key={i} position={[0, 0.12, cz]}>
            <boxGeometry args={[1.35, 0.2, segLen * 0.96]} />
            <meshStandardMaterial color={col} roughness={0.5} clippingPlanes={clippingPlanes} />
          </mesh>
        );
      })}
    </group>
  );
}

export function DetailedRecyclingShelter3D({
  position,
  clippingPlanes,
}: {
  position: [number, number, number];
} & ClipProps) {
  return (
    <group position={position}>
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[3.4, 0.12, 2.0]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.8} clippingPlanes={clippingPlanes} />
      </mesh>
      {/* Canopy pillars & shelter roof */}
      {[-1.5, 1.5].map((px, i) => (
        <mesh key={i} position={[px, 1.0, -0.8]}>
          <cylinderGeometry args={[0.07, 0.07, 2.0, 8]} />
          <meshStandardMaterial color="#393f4b" clippingPlanes={clippingPlanes} />
        </mesh>
      ))}
      <mesh position={[0, 2.05, 0]}>
        <boxGeometry args={[3.5, 0.12, 2.1]} />
        <meshStandardMaterial color="#15803d" roughness={0.5} clippingPlanes={clippingPlanes} />
      </mesh>
      {/* 3 color-coded sorting bins (Paper Blue, Plastic Yellow, Organic Green) */}
      {[
        { bx: -0.95, col: "#2563eb" },
        { bx: 0, col: "#eab308" },
        { bx: 0.95, col: "#16a34a" },
      ].map((b, i) => (
        <group key={i} position={[b.bx, 0.12, 0]}>
          <mesh position={[0, 0.56, 0]}>
            <boxGeometry args={[0.72, 1.0, 0.85]} />
            <meshStandardMaterial color="#334155" roughness={0.6} clippingPlanes={clippingPlanes} />
          </mesh>
          <mesh position={[0, 1.08, 0]}>
            <boxGeometry args={[0.76, 0.12, 0.9]} />
            <meshStandardMaterial color={b.col} roughness={0.45} clippingPlanes={clippingPlanes} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function DetailedBadBins3D({
  position,
  clippingPlanes,
}: {
  position: [number, number, number];
} & ClipProps) {
  return (
    <group position={position}>
      {[-0.8, 0.8].map((bx, i) => (
        <group key={i} position={[bx, 0, i * 0.25 - 0.1]}>
          <mesh position={[0, 0.65, 0]}>
            <boxGeometry args={[1.05, 1.2, 0.95]} />
            <meshStandardMaterial color="#910029" roughness={0.75} clippingPlanes={clippingPlanes} />
          </mesh>
          {/* Overflowing crooked lid + spill bags */}
          <mesh position={[0.08, 1.32, 0]} rotation={[0.15, 0, -0.25]}>
            <boxGeometry args={[1.1, 0.12, 1.0]} />
            <meshStandardMaterial color="#dc2626" clippingPlanes={clippingPlanes} />
          </mesh>
          <mesh position={[0.3, 0.24, 0.68]}>
            <dodecahedronGeometry args={[0.26, 0]} />
            <meshStandardMaterial color="#78350f" roughness={0.95} clippingPlanes={clippingPlanes} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
