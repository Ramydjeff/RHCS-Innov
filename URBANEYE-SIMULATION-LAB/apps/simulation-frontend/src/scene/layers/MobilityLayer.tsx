import { useMemo } from "react";
import { DetectionBoundingBox } from "../../assets/DetectionBoundingBox";
import { useUrbanStore } from "../../store/useUrbanStore";
import { isAxisGreen } from "../../world/IntersectionSystem";
import { BUS_STOPS } from "../../world/MobilityInfrastructure";
import type { ParkingCategory } from "../../world/ParkingInfrastructure";

const PARKING_ACCENT: Record<ParkingCategory, string> = {
  car: "#ECF4F7",
  motorcycle: "#f59e0b",
  bicycle: "#10b981",
  scooter: "#38bdf8",
  delivery: "#a78bfa",
  pmr: "#60a5fa",
};

export default function MobilityLayer() {
  const nodes = useUrbanStore((state) => state.nodes);
  const edges = useUrbanStore((state) => state.edges);
  const signals = useUrbanStore((state) => state.signals);
  const parkingZones = useUrbanStore((state) => state.parkingZones);
  const conflicts = useUrbanStore((state) => state.conflicts);
  const showTelemetryTags = useUrbanStore((state) => state.showTelemetryTags);
  const selectedParkingId = useUrbanStore((state) => state.selectedParkingId);
  const selectedSignalId = useUrbanStore((state) => state.selectedSignalId);
  const selectParking = useUrbanStore((state) => state.selectParking);
  const selectSignal = useUrbanStore((state) => state.selectSignal);

  const bikeEdges = useMemo(() => edges.filter((e) => e.hasProtectedBikeLane), [edges]);
  const oneWayEdges = useMemo(() => edges.filter((e) => e.isOneWay), [edges]);
  const busLaneEdges = useMemo(
    () => edges.filter((e) => e.hasBusLane && e.id.endsWith(":F")),
    [edges]
  );
  const closedEdges = useMemo(
    () =>
      edges.filter(
        (e) => e.isClosed && (e.id.endsWith(":F") || e.id.endsWith(":OW"))
      ),
    [edges]
  );
  const congestedEdges = useMemo(
    () => edges.filter((e) => e.congestionLevel >= 0.35 && !e.isClosed),
    [edges]
  );
  const activeHighConflicts = useMemo(
    () =>
      conflicts
        .filter(
          (c) =>
            c.lifecycle !== "RESOLVED" &&
            (c.riskLevel === "CRITICAL" || c.riskLevel === "HIGH")
        )
        .slice(0, 4),
    [conflicts]
  );

  return (
    <group>
      {/* Protected Bike Lanes along right side of enabled edges */}
      {bikeEdges.map((edge) => {
        const from = nodes[edge.from];
        const to = nodes[edge.to];
        if (!from || !to) return null;
        const offset = edge.roadType === "main" ? 7.8 : 5.0;
        const cx = (from.x + to.x) / 2 + edge.rightX * offset;
        const cz = (from.z + to.z) / 2 + edge.rightZ * offset;
        const angle = Math.atan2(edge.dirX, edge.dirZ);

        return (
          <group key={`bike-${edge.id}`} position={[cx, 0.08, cz]} rotation={[0, angle, 0]}>
            <mesh receiveShadow>
              <boxGeometry args={[1.5, 0.025, edge.lengthM - 16]} />
              <meshStandardMaterial color="#10b981" roughness={0.75} />
            </mesh>
            {/* Physical curb separator */}
            <mesh position={[-0.85, 0.06, 0]}>
              <boxGeometry args={[0.18, 0.1, edge.lengthM - 16]} />
              <meshStandardMaterial color="#ECF4F7" roughness={0.6} />
            </mesh>
          </group>
        );
      })}

      {/* One-Way Directional Arrows */}
      {oneWayEdges.map((edge) => {
        const from = nodes[edge.from];
        const to = nodes[edge.to];
        if (!from || !to) return null;
        const cx = (from.x + to.x) / 2;
        const cz = (from.z + to.z) / 2;
        const angle = Math.atan2(edge.dirX, edge.dirZ);
        return (
          <mesh
            key={`ow-${edge.id}`}
            position={[cx, 0.085, cz]}
            rotation={[Math.PI / 2, 0, -angle]}
          >
            <coneGeometry args={[1.4, 3.2, 3]} />
            <meshBasicMaterial color="#ECF4F7" transparent opacity={0.45} />
          </mesh>
        );
      })}

      {/* Dedicated Bus Lane Accent Strips */}
      {busLaneEdges.map((edge) => {
        const from = nodes[edge.from];
        const to = nodes[edge.to];
        if (!from || !to) return null;
        const cx = (from.x + to.x) / 2 + edge.rightX * 4.5;
        const cz = (from.z + to.z) / 2 + edge.rightZ * 4.5;
        const angle = Math.atan2(edge.dirX, edge.dirZ);
        return (
          <mesh
            key={`bus-${edge.id}`}
            position={[cx, 0.075, cz]}
            rotation={[0, angle, 0]}
          >
            <boxGeometry args={[0.35, 0.015, edge.lengthM - 18]} />
            <meshBasicMaterial color="#910029" transparent opacity={0.65} />
          </mesh>
        );
      })}

      {/* Closed Road What-if Barriers */}
      {closedEdges.map((edge) => {
        const from = nodes[edge.from];
        const to = nodes[edge.to];
        if (!from || !to) return null;
        const cx = (from.x + to.x) / 2;
        const cz = (from.z + to.z) / 2;
        const angle = Math.atan2(edge.dirX, edge.dirZ);
        return (
          <mesh
            key={`closed-${edge.id}`}
            position={[cx, 0.5, cz]}
            rotation={[0, angle, 0]}
          >
            <boxGeometry args={[edge.roadType === "main" ? 16 : 11, 0.8, 1.2]} />
            <meshStandardMaterial
              color="#910029"
              emissive="#910029"
              emissiveIntensity={0.8}
            />
          </mesh>
        );
      })}

      {/* Bus Stops */}
      {BUS_STOPS.map((stop) => (
        <group key={stop.id} position={[stop.position[0], 0.16, stop.position[2]]}>
          <mesh position={[0, 1.35, 0]} castShadow>
            <boxGeometry args={[5.5, 2.5, 2.0]} />
            <meshStandardMaterial color="#393f4b" roughness={0.5} />
          </mesh>
          <mesh position={[0, 2.7, 0]} castShadow>
            <boxGeometry args={[6.2, 0.22, 2.6]} />
            <meshStandardMaterial color="#ECF4F7" roughness={0.45} />
          </mesh>
          <mesh position={[0, 2.55, 1.05]}>
            <boxGeometry args={[4.5, 0.18, 0.08]} />
            <meshStandardMaterial color="#910029" emissive="#910029" emissiveIntensity={0.9} />
          </mesh>
        </group>
      ))}

      {/* Smart Parking Zones */}
      {parkingZones.map((pz) => {
        const isSelected = selectedParkingId === pz.parking_id;
        const [w, h, d] = pz.dimensions;
        const accent = PARKING_ACCENT[pz.type];
        const occRatio = pz.capacity > 0 ? pz.occupied / pz.capacity : 0;
        const barColor =
          pz.status === "critical"
            ? "#910029"
            : pz.status === "warning"
              ? "#f59e0b"
              : "#10b981";

        return (
          <group
            key={pz.parking_id}
            position={[pz.position[0], 0.16, pz.position[2]]}
            onClick={(e) => {
              e.stopPropagation();
              selectParking(pz.parking_id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
            }}
          >
            {/* Base pad */}
            <mesh position={[0, h / 2, 0]} receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial
                color="#252b35"
                roughness={0.85}
                emissive={isSelected ? "#910029" : "#000000"}
                emissiveIntensity={isSelected ? 0.35 : 0}
              />
            </mesh>
            {/* Category stripe */}
            <mesh position={[0, h + 0.02, d * 0.44]}>
              <boxGeometry args={[w * 0.94, 0.04, 0.28]} />
              <meshStandardMaterial color={accent} />
            </mesh>
            {/* Live 3D Occupancy Pillar */}
            <mesh position={[-w * 0.42, 0.8 + occRatio * 1.4, -d * 0.36]}>
              <boxGeometry args={[0.7, 1.4 + occRatio * 2.8, 0.7]} />
              <meshStandardMaterial
                color={barColor}
                emissive={barColor}
                emissiveIntensity={0.65}
              />
            </mesh>

            {(isSelected || pz.status === "critical") && (
              <DetectionBoundingBox
                width={w}
                height={2.6}
                depth={d}
                color={pz.status === "critical" ? "#910029" : accent}
                label={`${pz.parking_id} (${pz.occupied}/${pz.capacity})`}
                isSelected={isSelected}
              />
            )}
          </group>
        );
      })}

      {/* Smart Traffic Signals at Major Intersections */}
      {signals.map((sig) => {
        const isSelected = selectedSignalId === sig.id;
        const nsGreen = isAxisGreen(sig.phase, "NS");
        const ewGreen = isAxisGreen(sig.phase, "EW");
        const nsColor = nsGreen
          ? "#22c55e"
          : sig.phase === "NS_YELLOW"
            ? "#f59e0b"
            : "#ef4444";
        const ewColor = ewGreen
          ? "#22c55e"
          : sig.phase === "EW_YELLOW"
            ? "#f59e0b"
            : "#ef4444";

        return (
          <group
            key={sig.id}
            position={[sig.x + 10.5, 0.16, sig.z + 10.5]}
            onClick={(e) => {
              e.stopPropagation();
              selectSignal(sig.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
            }}
          >
            {/* Signal Mast */}
            <mesh position={[0, 3.6, 0]} castShadow>
              <cylinderGeometry args={[0.18, 0.24, 7.2, 8]} />
              <meshStandardMaterial color="#393f4b" metalness={0.6} />
            </mesh>
            {/* NS Signal Head */}
            <mesh position={[-0.6, 6.4, 0]}>
              <boxGeometry args={[0.7, 1.3, 0.5]} />
              <meshStandardMaterial color="#181b21" />
            </mesh>
            <mesh position={[-0.6, 6.4, 0]}>
              <sphereGeometry args={[0.38, 12, 12]} />
              <meshStandardMaterial
                color={nsColor}
                emissive={nsColor}
                emissiveIntensity={1.6}
              />
            </mesh>
            {/* EW Signal Head */}
            <mesh position={[0.6, 6.4, 0]}>
              <boxGeometry args={[0.5, 1.3, 0.7]} />
              <meshStandardMaterial color="#181b21" />
            </mesh>
            <mesh position={[0.6, 6.4, 0]}>
              <sphereGeometry args={[0.38, 12, 12]} />
              <meshStandardMaterial
                color={ewColor}
                emissive={ewColor}
                emissiveIntensity={1.6}
              />
            </mesh>

            {isSelected && (
              <DetectionBoundingBox
                width={3.5}
                height={7.5}
                depth={3.5}
                color="#910029"
                label={`${sig.id} · ${sig.phase}`}
                isSelected
              />
            )}
          </group>
        );
      })}

      {/* Edge Congestion Overlay Strips (Observed State) */}
      {congestedEdges.map((edge) => {
        const cong = edge.congestionLevel;
        const from = nodes[edge.from];
        const to = nodes[edge.to];
        if (!from || !to) return null;
        const cx = (from.x + to.x) / 2 + edge.rightX * 2.4;
        const cz = (from.z + to.z) / 2 + edge.rightZ * 2.4;
        const angle = Math.atan2(edge.dirX, edge.dirZ);
        return (
          <mesh
            key={`cong-${edge.id}`}
            position={[cx, 0.085, cz]}
            rotation={[0, angle, 0]}
          >
            <boxGeometry args={[1.4, 0.02, edge.lengthM - 16]} />
            <meshBasicMaterial
              color={cong >= 0.65 ? "#910029" : "#f59e0b"}
              transparent
              opacity={0.5}
            />
          </mesh>
        );
      })}

      {/* Spatial TTC Conflict-Risk Markers (lightweight 3D rings without DOM portals) */}
      {showTelemetryTags &&
        activeHighConflicts.map((cnf) => (
          <mesh
            key={cnf.id}
            position={[cnf.position[0], 0.28, cnf.position[2]]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[2.2, 3.2, 16]} />
            <meshBasicMaterial
              color={cnf.riskLevel === "CRITICAL" ? "#910029" : "#f59e0b"}
              transparent
              opacity={0.85}
            />
          </mesh>
        ))}
    </group>
  );
}
