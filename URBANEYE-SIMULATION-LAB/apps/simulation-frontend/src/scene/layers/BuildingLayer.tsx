import { useState, type ReactNode } from "react";
import { DetectionBoundingBox } from "../../assets/DetectionBoundingBox";
import type { AssetStatus, BuildingStyle } from "../../assets/asset.types";
import { buildings } from "../data/buildings";
import {
  UsthbAuditoriumMesh,
  UsthbCircularDrumMesh,
  UsthbEsplanadeMesh,
  UsthbFacultyWingMesh,
  UsthbLibraryMesh,
  UsthbPatioComplexMesh,
  UsthbRectoratMesh,
  UsthbSerpentBridgeMesh,
  UsthbSportsHallMesh,
  UsthbStadiumMesh,
  UsthbTeachingBarMesh,
  UsthbWaterTowerMesh,
  type UsthbMeshProps,
} from "../prefabs/Usthb3DCampus";
import { useUrbanStore } from "../../store/useUrbanStore";

const USTHB_SHAPE_RENDERERS: Record<string, (props: UsthbMeshProps) => ReactNode> = {
  usthb_esplanade: (p) => <UsthbEsplanadeMesh {...p} />,
  usthb_auditorium: (p) => <UsthbAuditoriumMesh {...p} />,
  usthb_library: (p) => <UsthbLibraryMesh {...p} />,
  usthb_serpent: (p) => <UsthbSerpentBridgeMesh {...p} />,
  usthb_rectorat: (p) => <UsthbRectoratMesh {...p} />,
  usthb_teaching_bar: (p) => <UsthbTeachingBarMesh {...p} />,
  usthb_patio: (p) => <UsthbPatioComplexMesh {...p} />,
  usthb_faculty: (p) => <UsthbFacultyWingMesh {...p} />,
  usthb_circular: (p) => <UsthbCircularDrumMesh {...p} />,
  usthb_water_tower: (p) => <UsthbWaterTowerMesh {...p} />,
  usthb_stadium: (p) => <UsthbStadiumMesh {...p} />,
  usthb_sports_hall: (p) => <UsthbSportsHallMesh {...p} />,
};

function BuildingMesh({
  id,
  w,
  h,
  d,
  style,
  status,
  isBlueprint,
  emissive,
  emissiveIntensity,
  shape,
  usthbVariant,
}: {
  id: string;
  w: number;
  h: number;
  d: number;
  style: BuildingStyle;
  status: AssetStatus;
  isBlueprint: boolean;
  emissive: string;
  emissiveIntensity: number;
  shape?: string;
  usthbVariant?: string;
}) {
  if (shape && USTHB_SHAPE_RENDERERS[shape]) {
    return USTHB_SHAPE_RENDERERS[shape]({
      w,
      h,
      d,
      status,
      isBlueprint,
      emissive,
      emissiveIntensity,
      usthbVariant,
    });
  }
  const bodyTint =
    status === "critical"
      ? "#dfd0d5"
      : status === "warning"
        ? "#e4eaf0"
        : "#ECF4F7";
  const accentColor = status === "operational" ? "#393f4b" : "#910029";
  const beaconColor = status === "operational" ? "#ECF4F7" : "#910029";

  if (style === "office_tower") {
    const podiumH = Math.min(3.5, h * 0.22);
    const shaftH = h - podiumH - 1.2;
    const shaftW = w * 0.84;
    const shaftD = d * 0.84;

    return (
      <group>
        <mesh position={[0, podiumH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, podiumH, d]} />
          <meshStandardMaterial
            color="#393f4b"
            roughness={0.65}
            metalness={0.2}
            wireframe={isBlueprint}
          />
        </mesh>
        <mesh position={[0, podiumH + 0.15, 0]} castShadow>
          <boxGeometry args={[w * 1.03, 0.3, d * 1.03]} />
          <meshStandardMaterial
            color={bodyTint}
            roughness={0.5}
            wireframe={isBlueprint}
          />
        </mesh>
        <mesh
          position={[0, podiumH + shaftH / 2 + 0.25, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[shaftW, shaftH, shaftD]} />
          <meshStandardMaterial
            color="#202631"
            roughness={0.28}
            metalness={0.55}
            wireframe={isBlueprint}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {[
          [-shaftW * 0.48, -shaftD * 0.48],
          [shaftW * 0.48, -shaftD * 0.48],
          [-shaftW * 0.48, shaftD * 0.48],
          [shaftW * 0.48, shaftD * 0.48],
        ].map(([cx, cz], idx) => (
          <mesh
            key={idx}
            position={[cx, podiumH + shaftH / 2 + 0.25, cz]}
            castShadow
          >
            <boxGeometry args={[w * 0.09, shaftH + 0.35, d * 0.09]} />
            <meshStandardMaterial
              color={bodyTint}
              roughness={0.5}
              wireframe={isBlueprint}
            />
          </mesh>
        ))}
        {[0.22, 0.46, 0.7, 0.9].map((ratio, idx) => (
          <mesh key={idx} position={[0, podiumH + shaftH * ratio + 0.25, 0]}>
            <boxGeometry args={[shaftW * 1.03, 0.28, shaftD * 1.03]} />
            <meshStandardMaterial
              color="#393f4b"
              roughness={0.6}
              wireframe={isBlueprint}
            />
          </mesh>
        ))}
        <mesh position={[0, h - 0.6, 0]} castShadow>
          <boxGeometry args={[shaftW * 0.92, 0.95, shaftD * 0.92]} />
          <meshStandardMaterial
            color={bodyTint}
            roughness={0.45}
            wireframe={isBlueprint}
          />
        </mesh>
        <mesh position={[0, h - 0.14, 0]}>
          <boxGeometry args={[shaftW * 0.94, 0.2, shaftD * 0.94]} />
          <meshStandardMaterial
            color={accentColor}
            emissive={status === "operational" ? "#000000" : "#910029"}
            emissiveIntensity={0.85}
          />
        </mesh>
        <mesh position={[shaftW * 0.2, h + 1.1, -shaftD * 0.2]}>
          <cylinderGeometry args={[0.08, 0.12, 2.2, 6]} />
          <meshStandardMaterial color="#ECF4F7" metalness={0.7} />
        </mesh>
      </group>
    );
  }

  if (id === "BUILD-0051") {
    // Mosquée Salman El Farissi: prayer hall + central dome + slender minaret
    return (
      <group>
        <mesh position={[0, 5.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.85, 11, d * 0.85]} />
          <meshStandardMaterial
            color="#f1ede4"
            roughness={0.58}
            wireframe={isBlueprint}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <mesh position={[0, 11.4, 0]} castShadow>
          <sphereGeometry args={[8.5, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#0f766e" roughness={0.4} metalness={0.2} wireframe={isBlueprint} />
        </mesh>
        <mesh position={[w * 0.36, h * 0.5, -d * 0.36]} castShadow>
          <boxGeometry args={[3.6, h, 3.6]} />
          <meshStandardMaterial color="#e7decb" roughness={0.55} wireframe={isBlueprint} />
        </mesh>
        <mesh position={[w * 0.36, h + 1.5, -d * 0.36]}>
          <coneGeometry args={[2.4, 4.2, 12]} />
          <meshStandardMaterial color="#0f766e" roughness={0.4} />
        </mesh>
      </group>
    );
  }

  if (id === "BUILD-0047") {
    // Pont Bab Ezzouar: elevated bridge deck + piers + guardrails
    return (
      <group>
        <mesh position={[0, 7.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, 1.8, d]} />
          <meshStandardMaterial
            color="#475569"
            roughness={0.75}
            wireframe={isBlueprint}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {[-w * 0.35, 0, w * 0.35].map((px, idx) => (
          <mesh key={idx} position={[px, 3.4, 0]} castShadow>
            <boxGeometry args={[3.5, 6.8, d * 0.72]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.7} wireframe={isBlueprint} />
          </mesh>
        ))}
        <mesh position={[0, 8.9, d * 0.46]}>
          <boxGeometry args={[w, 1.0, 0.5]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>
        <mesh position={[0, 8.9, -d * 0.46]}>
          <boxGeometry args={[w, 1.0, 0.5]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>
      </group>
    );
  }

  if (id === "BUILD-0050") {
    // Métro Bab Ezzouar: station canopy + M emblem beacon
    return (
      <group>
        <mesh position={[0, 2.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, 5.2, d]} />
          <meshStandardMaterial
            color="#1e293b"
            roughness={0.35}
            metalness={0.5}
            wireframe={isBlueprint}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <mesh position={[0, 5.7, 0]}>
          <boxGeometry args={[w * 1.08, 0.65, d * 1.08]} />
          <meshStandardMaterial color="#0284c7" emissive="#0284c7" emissiveIntensity={0.45} />
        </mesh>
      </group>
    );
  }

  if (id === "BUILD-0044") {
    // Quartier d'Affaires: twin modern glass towers on shared podium
    return (
      <group>
        <mesh position={[0, 3, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, 6, d]} />
          <meshStandardMaterial color="#334155" roughness={0.6} wireframe={isBlueprint} />
        </mesh>
        <mesh position={[-w * 0.24, 28, 0]} castShadow>
          <boxGeometry args={[w * 0.36, 44, d * 0.68]} />
          <meshStandardMaterial
            color="#1e3a5f"
            metalness={0.65}
            roughness={0.22}
            wireframe={isBlueprint}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <mesh position={[w * 0.22, 23, 4]} castShadow>
          <boxGeometry args={[w * 0.34, 34, d * 0.62]} />
          <meshStandardMaterial
            color="#263448"
            metalness={0.6}
            roughness={0.26}
            wireframe={isBlueprint}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
      </group>
    );
  }

  if (style === "civic_campus" && w === 28 && d === 22 && h === 12) {
    // CFPA Ben Mahdi Lounès: curved glass rotunda + warm facade + stone fence + black transformer cabin
    return (
      <group>
        {/* Main rectangular teaching wing */}
        <mesh position={[0, h / 2, 2]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.92, h, d * 0.56]} />
          <meshStandardMaterial
            color="#e7decb"
            roughness={0.62}
            wireframe={isBlueprint}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Curved glazed rotunda facing north (-Z toward street/fence) */}
        <mesh position={[0, h * 0.48, -d * 0.16]} castShadow receiveShadow>
          <cylinderGeometry args={[6.4, 6.4, h * 0.96, 20, 1, false, -Math.PI / 2, Math.PI]} />
          <meshStandardMaterial
            color="#1e293b"
            metalness={0.55}
            roughness={0.22}
            wireframe={isBlueprint}
          />
        </mesh>
        {/* Copper/terracotta cornice crown (matching Photo 1) */}
        <mesh position={[0, h - 0.6, -d * 0.16]} castShadow>
          <cylinderGeometry args={[6.9, 6.9, 1.4, 20]} />
          <meshStandardMaterial color="#b47b64" roughness={0.48} wireframe={isBlueprint} />
        </mesh>
        {/* Stone-clad perimeter wall + wrought iron fence top along -Z */}
        <mesh position={[0, 0.75, -d * 0.58]}>
          <boxGeometry args={[w * 1.04, 1.5, 0.5]} />
          <meshStandardMaterial color="#c7b299" roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.2, -d * 0.58]}>
          <boxGeometry args={[w * 1.04, 1.4, 0.16]} />
          <meshStandardMaterial color="#181c22" metalness={0.5} roughness={0.4} />
        </mesh>
        {/* Adjacent black electrical/utility cabin (matching Photo 2) */}
        <mesh position={[-w * 0.38, 1.9, -d * 0.44]} castShadow>
          <boxGeometry args={[4.6, 3.8, 3.8]} />
          <meshStandardMaterial color="#16181d" roughness={0.8} />
        </mesh>
      </group>
    );
  }

  if (style === "civic_campus") {
    const baseH = 2.4;
    const upperH = h - baseH - 0.9;
    return (
      <group>
        <mesh position={[0, baseH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.9, baseH, d * 0.84]} />
          <meshStandardMaterial
            color="#222833"
            roughness={0.4}
            metalness={0.35}
            wireframe={isBlueprint}
          />
        </mesh>
        {[-0.36, -0.12, 0.12, 0.36].map((rx, idx) => (
          <mesh key={idx} position={[w * rx, baseH / 2, d * 0.46]} castShadow>
            <boxGeometry args={[0.55, baseH, 0.55]} />
            <meshStandardMaterial
              color={bodyTint}
              roughness={0.5}
              wireframe={isBlueprint}
            />
          </mesh>
        ))}
        <mesh position={[0, baseH + upperH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, upperH, d]} />
          <meshStandardMaterial
            color={bodyTint}
            roughness={0.55}
            wireframe={isBlueprint}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {[0.35, 0.7].map((r, idx) => (
          <mesh key={idx} position={[0, baseH + upperH * r, 0]}>
            <boxGeometry args={[w * 1.02, 0.65, d * 1.02]} />
            <meshStandardMaterial
              color="#393f4b"
              roughness={0.35}
              metalness={0.4}
              wireframe={isBlueprint}
            />
          </mesh>
        ))}
        <mesh position={[0, h - 0.45, 0]} castShadow>
          <boxGeometry args={[w * 0.6, 0.85, d * 0.55]} />
          <meshStandardMaterial
            color="#393f4b"
            roughness={0.45}
            wireframe={isBlueprint}
          />
        </mesh>
        <mesh position={[w * 0.35, h - 0.75, d * 0.35]}>
          <sphereGeometry args={[0.28, 10, 10]} />
          <meshStandardMaterial
            color={beaconColor}
            emissive={beaconColor}
            emissiveIntensity={status === "operational" ? 0.5 : 1.6}
          />
        </mesh>
      </group>
    );
  }

  if (style === "utility_hub" && h >= 17) {
    // Bab Ezzouar Water Tower (Château d'eau)
    return (
      <group>
        <mesh position={[0, h * 0.36, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[w * 0.24, w * 0.3, h * 0.72, 16]} />
          <meshStandardMaterial
            color="#d6d3cb"
            roughness={0.7}
            wireframe={isBlueprint}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <mesh position={[0, h * 0.82, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[w * 0.48, w * 0.34, h * 0.28, 18]} />
          <meshStandardMaterial
            color="#e7e4dc"
            roughness={0.55}
            wireframe={isBlueprint}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <mesh position={[0, h * 0.98, 0]}>
          <cylinderGeometry args={[w * 0.45, w * 0.45, 0.4, 18]} />
          <meshStandardMaterial color="#393f4b" roughness={0.6} />
        </mesh>
      </group>
    );
  }

  if (style === "utility_hub") {
    return (
      <group>
        <mesh position={[0, (h * 0.78) / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h * 0.78, d]} />
          <meshStandardMaterial
            color="#393f4b"
            roughness={0.62}
            metalness={0.28}
            wireframe={isBlueprint}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {[-0.36, 0, 0.36].map((rx, idx) => (
          <mesh key={idx} position={[w * rx, (h * 0.82) / 2, 0]} castShadow>
            <boxGeometry args={[0.7, h * 0.84, d * 1.05]} />
            <meshStandardMaterial
              color={bodyTint}
              roughness={0.5}
              wireframe={isBlueprint}
            />
          </mesh>
        ))}
        <mesh position={[-w * 0.2, h * 0.88, 0]} castShadow>
          <boxGeometry args={[w * 0.42, h * 0.2, d * 0.58]} />
          <meshStandardMaterial
            color="#262b34"
            roughness={0.5}
            wireframe={isBlueprint}
          />
        </mesh>
        <mesh position={[0, h * 0.72, d * 0.51]}>
          <boxGeometry args={[w * 0.85, 0.32, 0.12]} />
          <meshStandardMaterial
            color={accentColor}
            emissive={status === "operational" ? "#ECF4F7" : "#910029"}
            emissiveIntensity={status === "operational" ? 0.4 : 1.7}
          />
        </mesh>
      </group>
    );
  }

  // residential_terrace
  const retailH = 3.0;
  const bodyH = Math.max(h - retailH - 1.5, 3.0);
  return (
    <group>
      <mesh position={[0, retailH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.96, retailH, d * 0.96]} />
        <meshStandardMaterial
          color="#393f4b"
          roughness={0.65}
          metalness={0.18}
          wireframe={isBlueprint}
        />
      </mesh>
      <mesh position={[0, retailH + 0.15, 0]} castShadow>
        <boxGeometry args={[w * 1.04, 0.28, d * 1.04]} />
        <meshStandardMaterial
          color={bodyTint}
          roughness={0.55}
          wireframe={isBlueprint}
        />
      </mesh>
      <mesh position={[0, retailH + bodyH / 2 + 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, bodyH, d]} />
        <meshStandardMaterial
          color={bodyTint}
          roughness={0.58}
          wireframe={isBlueprint}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {[0.28, 0.56, 0.84].map((ratio, idx) => (
        <mesh key={idx} position={[0, retailH + bodyH * ratio + 0.25, 0]}>
          <boxGeometry args={[w * 1.025, 0.55, d * 1.025]} />
          <meshStandardMaterial
            color="#2b313c"
            roughness={0.4}
            metalness={0.35}
            wireframe={isBlueprint}
          />
        </mesh>
      ))}
      {[-0.25, 0.25].map((rx, idx) => (
        <mesh key={idx} position={[w * rx, retailH + bodyH / 2 + 0.25, 0]} castShadow>
          <boxGeometry args={[0.55, bodyH + 0.3, d * 1.05]} />
          <meshStandardMaterial
            color="#393f4b"
            roughness={0.6}
            wireframe={isBlueprint}
          />
        </mesh>
      ))}
      <mesh position={[-w * 0.1, h - 0.65, 0]} castShadow>
        <boxGeometry args={[w * 0.65, 1.3, d * 0.7]} />
        <meshStandardMaterial
          color="#393f4b"
          roughness={0.65}
          wireframe={isBlueprint}
        />
      </mesh>
      <mesh position={[w * 0.32, h - 1.1, d * 0.32]}>
        <sphereGeometry args={[0.28, 10, 10]} />
        <meshStandardMaterial
          color={beaconColor}
          emissive={beaconColor}
          emissiveIntensity={status === "operational" ? 0.5 : 1.7}
        />
      </mesh>
    </group>
  );
}

export default function BuildingLayer({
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

  return (
    <group>
      {buildings.map((b) => {
        const liveAsset = assets.find((a) => a.asset_id === b.id);
        const liveStatus = liveAsset?.status ?? b.status;
        const hasFloors = liveAsset?.floors !== null && liveAsset?.floors !== undefined;
        const isSelected = selectedAssetId === b.id;
        const isHovered = hoveredId === b.id;
        const [w, h, d] = b.dimensions;
        const shape = typeof b.metadata?.shape === "string" ? b.metadata.shape : undefined;
        const usthbVariant =
          typeof b.metadata?.usthbWing === "string" ? b.metadata.usthbWing : undefined;
        const isUsthbCustom = Boolean(shape && USTHB_SHAPE_RENDERERS[shape]);
        const showBox =
          isSelected || (showTelemetryTags && liveStatus !== "operational");
        const boxColor =
          liveStatus === "critical" || isSelected
            ? "#910029"
            : liveStatus === "warning"
              ? "#e11d48"
              : "#ECF4F7";

        return (
          <group
            key={b.id}
            position={[b.position[0], 0.14, b.position[2]]}
            rotation={[0, b.rotationY ?? 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectId(b.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredId(b.id);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              setHoveredId(null);
              document.body.style.cursor = "auto";
            }}
          >
            {/* Georeferenced cadastral footprint apron (emprise au sol) */}
            {!isUsthbCustom && (
              <mesh position={[0, 0.04, 0]} receiveShadow>
                <boxGeometry args={[w + 1.1, 0.08, d + 1.1]} />
                <meshStandardMaterial
                  color={
                    isSelected
                      ? "#910029"
                      : isHovered
                        ? "#38bdf8"
                        : hasFloors
                          ? "#2b3340"
                          : "#78350f"
                  }
                  roughness={0.85}
                  wireframe={isBlueprint}
                />
              </mesh>
            )}
            <BuildingMesh
              id={b.id}
              w={w}
              h={h}
              d={d}
              style={b.style}
              status={liveStatus}
              isBlueprint={isBlueprint}
              emissive={
                isSelected ? "#910029" : isHovered ? "#4e5768" : "#000000"
              }
              emissiveIntensity={isSelected ? 0.28 : isHovered ? 0.14 : 0}
              shape={shape}
              usthbVariant={usthbVariant}
            />
            {showBox && (
              <DetectionBoundingBox
                width={w}
                height={h}
                depth={d}
                color={boxColor}
                label={
                  liveStatus === "operational"
                    ? `${b.id}${hasFloors ? ` · R+${Math.max(0, (liveAsset?.floors ?? 1) - 1)}` : ""}`
                    : `${b.id} · ${liveStatus.toUpperCase()}`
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
