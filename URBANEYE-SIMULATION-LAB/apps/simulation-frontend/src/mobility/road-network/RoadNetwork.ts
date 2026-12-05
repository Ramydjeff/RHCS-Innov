import {
  horizontalRoadIdForZ,
  NETWORK_GRID_COORDS,
  ROAD_CORRIDORS,
  verticalRoadIdForX,
} from "./network.data";
import type {
  RoadEdge,
  RoadNetworkSummary,
  RoadNode,
  RoutingMode,
} from "./types";

const ALL_MODES: RoutingMode[] = [
  "car",
  "motorcycle",
  "bicycle",
  "scooter",
  "bus",
  "pedestrian",
  "delivery",
  "emergency",
];

/**
 * Computes which corridors receive protected bike lanes to match the requested
 * road-surface percentage target (mathematical surface allocation, not arbitrary thresholds).
 */
export function selectBikeLaneCorridorsBySurfaceTarget(
  targetPercent: number,
  protectedBikeLanes: boolean
): Set<string> {
  const selected = new Set<string>();
  if (!protectedBikeLanes || targetPercent <= 0) return selected;

  const corridorLengthM = 350; // [-175..175] primary grid span per corridor
  const corridors = Object.values(ROAD_CORRIDORS).sort(
    (a, b) => a.bikePriorityRank - b.bikePriorityRank
  );
  const totalRoadSurfaceM2 = corridors.reduce(
    (sum, c) => sum + corridorLengthM * c.widthM,
    0
  );
  const targetSurfaceM2 = (targetPercent / 100) * totalRoadSurfaceM2;

  let accumulatedBikeM2 = 0;
  for (const c of corridors) {
    if (accumulatedBikeM2 >= targetSurfaceM2) break;
    const laneWidth = c.type === "main" ? 1.8 : 1.5;
    const sides = c.isOneWay ? 1 : 2;
    selected.add(c.roadId);
    accumulatedBikeM2 += corridorLengthM * laneWidth * sides;
  }

  return selected;
}

export function computeActualCyclingSurfacePercent(edges: RoadEdge[]): number {
  const uniqueSegments = new Map<
    string,
    { roadSurface: number; bikeSurface: number }
  >();
  for (const e of edges) {
    const pairKey = e.from < e.to ? `${e.from}-${e.to}` : `${e.to}-${e.from}`;
    const existing = uniqueSegments.get(pairKey) ?? {
      roadSurface: e.lengthM * e.roadWidthM,
      bikeSurface: 0,
    };
    if (e.hasProtectedBikeLane) {
      existing.bikeSurface += e.lengthM * e.bikeLaneWidthM;
    }
    uniqueSegments.set(pairKey, existing);
  }
  let totalRoad = 0;
  let totalBike = 0;
  uniqueSegments.forEach((v) => {
    totalRoad += v.roadSurface;
    totalBike += v.bikeSurface;
  });
  return totalRoad > 0 ? Number(((totalBike / totalRoad) * 100).toFixed(1)) : 0;
}

export function createRoadNetwork(
  cyclingPercent: number,
  protectedBikeLanes: boolean
): {
  nodes: Record<string, RoadNode>;
  edges: RoadEdge[];
} {
  const nodes: Record<string, RoadNode> = {};
  NETWORK_GRID_COORDS.forEach((z, gz) => {
    NETWORK_GRID_COORDS.forEach((x, gx) => {
      const id = `N-${gx}-${gz}`;
      nodes[id] = { id, x, z, gridX: gx, gridZ: gz };
    });
  });

  const bikeCorridors = selectBikeLaneCorridorsBySurfaceTarget(
    cyclingPercent,
    protectedBikeLanes
  );
  const edges: RoadEdge[] = [];

  const pushCorridorSegment = (aId: string, bId: string, roadId: string) => {
    const meta = ROAD_CORRIDORS[roadId];
    const a = nodes[aId];
    const b = nodes[bId];
    const hasBike = bikeCorridors.has(roadId);
    const bikeWidth = meta.type === "main" ? 1.8 : 1.5;

    const addEdge = (fromNode: RoadNode, toNode: RoadNode, suffix: string) => {
      const dx = toNode.x - fromNode.x;
      const dz = toNode.z - fromNode.z;
      const len = Math.sqrt(dx * dx + dz * dz);
      const dirX = dx / len;
      const dirZ = dz / len;
      const rightX = -dirZ;
      const rightZ = dirX;
      const dirLanes = meta.isOneWay ? meta.lanes : Math.max(1, meta.lanes / 2);
      const capacityVehicles = Math.max(4, Math.round((len / 10) * dirLanes));

      edges.push({
        id: `${fromNode.id}->${toNode.id}:${suffix}`,
        roadId,
        from: fromNode.id,
        to: toNode.id,
        lengthM: len,
        roadWidthM: meta.widthM,
        lanes: dirLanes,
        capacityVehicles,
        congestionLevel: 0,
        speedLimitMs: meta.type === "main" ? 13.8 : 9.5,
        roadType: meta.type,
        isOneWay: meta.isOneWay,
        hasBusLane: meta.hasBusLane,
        hasProtectedBikeLane: hasBike,
        bikeLaneWidthM: hasBike ? bikeWidth : 0,
        bikeLaneCapacity: hasBike ? Math.round(len / 4) : 0,
        allowedModes: ALL_MODES,
        isClosed: false,
        dirX,
        dirZ,
        rightX,
        rightZ,
      });
    };

    if (meta.isOneWay) {
      if (meta.oneWayReversed) {
        addEdge(b, a, "OW");
      } else {
        addEdge(a, b, "OW");
      }
    } else {
      addEdge(a, b, "F");
      addEdge(b, a, "R");
    }
  };

  NETWORK_GRID_COORDS.forEach((z, gz) => {
    const roadId = horizontalRoadIdForZ(z);
    for (let gx = 0; gx < NETWORK_GRID_COORDS.length - 1; gx++) {
      pushCorridorSegment(`N-${gx}-${gz}`, `N-${gx + 1}-${gz}`, roadId);
    }
  });

  NETWORK_GRID_COORDS.forEach((x, gx) => {
    const roadId = verticalRoadIdForX(x);
    for (let gz = 0; gz < NETWORK_GRID_COORDS.length - 1; gz++) {
      pushCorridorSegment(`N-${gx}-${gz}`, `N-${gx}-${gz + 1}`, roadId);
    }
  });

  return { nodes, edges };
}

export function setRoadClosureConsistent(
  edges: RoadEdge[],
  roadId: string,
  closed: boolean
): RoadEdge[] {
  return edges.map((e) => (e.roadId === roadId ? { ...e, isClosed: closed } : e));
}

export function getRoadNetworkSummary(
  edges: RoadEdge[],
  roadId: string
): RoadNetworkSummary {
  const matching = edges.filter((e) => e.roadId === roadId);
  const first = matching[0];
  const avgCong =
    matching.length > 0
      ? matching.reduce((s, e) => s + e.congestionLevel, 0) / matching.length
      : 0;
  return {
    roadId,
    edgeCount: matching.length,
    speedLimitKmh: first ? Math.round(first.speedLimitMs * 3.6) : 34,
    isOneWay: first?.isOneWay ?? false,
    hasBusLane: first?.hasBusLane ?? false,
    hasProtectedBikeLane: matching.some((e) => e.hasProtectedBikeLane),
    capacityVehicles: matching.reduce((s, e) => s + e.capacityVehicles, 0),
    congestionLevel: Number(avgCong.toFixed(2)),
    isClosed: matching.some((e) => e.isClosed),
  };
}
