import type { ParkingZone } from "../../world/ParkingInfrastructure";
import {
  createSeededRng,
  findShortestPath,
  nearestNodeId,
  type RoadEdge,
  type RoadNode,
  type RoutingMode,
} from "../road-network";
import type { MobilityAgent } from "./AgentTypes";

const POPULATION_COUNTS: { type: RoutingMode; count: number; prefix: string; maxSpeedMs: number }[] = [
  { type: "car", count: 60, prefix: "CAR", maxSpeedMs: 12.2 },
  { type: "motorcycle", count: 15, prefix: "MOTO", maxSpeedMs: 11.4 },
  { type: "bicycle", count: 12, prefix: "BIKE", maxSpeedMs: 5.2 },
  { type: "scooter", count: 8, prefix: "SCOOT", maxSpeedMs: 4.8 },
  { type: "bus", count: 2, prefix: "BUS", maxSpeedMs: 9.2 },
  { type: "pedestrian", count: 80, prefix: "PED", maxSpeedMs: 1.45 },
  { type: "delivery", count: 4, prefix: "DLV", maxSpeedMs: 9.0 },
  { type: "emergency", count: 1, prefix: "EMG", maxSpeedMs: 16.5 },
];

export function estimateRouteMetrics(
  route: string[],
  nodes: Record<string, RoadNode>,
  nominalSpeedMs: number
): { distM: number; estTimeS: number } {
  let distM = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const a = nodes[route[i]];
    const b = nodes[route[i + 1]];
    if (a && b) distM += Math.hypot(b.x - a.x, b.z - a.z);
  }
  return {
    distM,
    estTimeS: distM / Math.max(1, nominalSpeedMs),
  };
}

export function spawnMultimodalAgents(params: {
  seed: number;
  nodes: Record<string, RoadNode>;
  edges: RoadEdge[];
  parkingZones: ParkingZone[];
}): MobilityAgent[] {
  const { seed, nodes, edges, parkingZones } = params;
  const rng = createSeededRng(seed);
  const nodeIds = Object.keys(nodes);
  const agents: MobilityAgent[] = [];

  for (const spec of POPULATION_COUNTS) {
    for (let i = 1; i <= spec.count; i++) {
      const id = `${spec.prefix}-${String(i).padStart(3, "0")}`;
      const startId = nodeIds[Math.floor(rng() * nodeIds.length)];
      let goalId = nodeIds[Math.floor(rng() * nodeIds.length)];
      if (goalId === startId) {
        goalId = nodeIds[(nodeIds.indexOf(startId) + 7) % nodeIds.length];
      }

      let targetParkingId: string | undefined;
      const parkCategory =
        spec.type === "car"
          ? "car"
          : spec.type === "motorcycle"
            ? "motorcycle"
            : spec.type === "bicycle"
              ? "bicycle"
              : spec.type === "scooter"
                ? "scooter"
                : spec.type === "delivery"
                  ? "delivery"
                  : undefined;

      if (parkCategory) {
        const matchingZones = parkingZones.filter((p) => p.type === parkCategory);
        if (matchingZones.length > 0) {
          const picked = matchingZones[Math.floor(rng() * matchingZones.length)];
          targetParkingId = picked.parking_id;
          goalId = nearestNodeId(nodes, picked.position[0], picked.position[2]);
        }
      }

      const route = findShortestPath({
        nodes,
        edges,
        startId,
        goalId,
        mode: spec.type,
      });

      const resolvedRoute = route.length > 1 ? route : [startId, goalId];
      const startNode = nodes[startId];
      const nextNode = nodes[resolvedRoute[1] ?? startId];
      const headingRad = Math.atan2(
        nextNode.x - startNode.x,
        nextNode.z - startNode.z
      );

      const initialProgress = resolvedRoute.length > 1 ? rng() * 60 : 0;
      const speedJitter = 0.85 + rng() * 0.25;
      const maxSpeedMs = spec.maxSpeedMs * speedJitter;
      const est = estimateRouteMetrics(resolvedRoute, nodes, maxSpeedMs * 0.85);

      agents.push({
        id,
        type: spec.type,
        state: "SPAWNED",
        tripPhase: "ROUTE_TRAVELLING",
        position: [startNode.x, 0.2, startNode.z],
        headingRad,
        speedMs: maxSpeedMs * 0.5,
        maxSpeedMs,
        accelMs2: 0,
        isBraking: false,
        route: resolvedRoute,
        routeIndex: 0,
        edgeProgressM: initialProgress,
        laneSign: 1,
        targetParkingId,
        parkedTimerS: 0,
        travelTimeS: 0,
        waitingTimeS: 0,
        idleTimeS: 0,
        parkingSearchTimeS: 0,
        distanceM: 0,
        usedBikeLaneM: 0,
        illegalParkFlag: false,
        illegalParkingStage: "NONE",
        illegalTimerS: 0,
        blockedDurationS: 0,
        lastRerouteSimTimeS: -999,
        reroutingCount: 0,
        initialEstimatedTimeS: est.estTimeS,
        initialEstimatedDistM: est.distM,
        additionalDistanceM: 0,
        congestionExposureS: 0,
        closureTimeLostS: 0,
        currentTripStartS: 0,
        completedTripDurationsS: [],
        tripCompletedCount: 0,
      });
    }
  }

  return agents;
}
