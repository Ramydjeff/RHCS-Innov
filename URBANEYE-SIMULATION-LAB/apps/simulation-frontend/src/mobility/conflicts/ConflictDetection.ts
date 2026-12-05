import type { MobilityAgent } from "../agents/AgentTypes";
import type { RoutingMode } from "../road-network";

export type ConflictRiskLevel = "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
export type ConflictLifecycle = "DETECTED" | "MONITORING" | "RESOLVED";
export type ConflictCategory =
  | "VEHICLE_TO_VEHICLE"
  | "VEHICLE_TO_PEDESTRIAN"
  | "VEHICLE_TO_CYCLIST"
  | "VEHICLE_TO_SCOOTER"
  | "INTERSECTION_CROSSING";

export interface ConflictThresholds {
  cellSizeM: number;
  maxDetectionDistM: number;
  criticalTtcS: number;
  highTtcS: number;
  moderateTtcS: number;
  criticalDistM: number;
  highDistM: number;
}

export const DEFAULT_CONFLICT_THRESHOLDS: ConflictThresholds = {
  cellSizeM: 20,
  maxDetectionDistM: 12,
  criticalTtcS: 1.5,
  highTtcS: 3.0,
  moderateTtcS: 5.0,
  criticalDistM: 2.2,
  highDistM: 4.0,
};

export interface ConflictEvent {
  id: string;
  pairKey: string;
  timestampSimS: number;
  lastUpdatedSimS: number;
  agentIds: [string, string];
  agentTypes: [RoutingMode, RoutingMode];
  position: [number, number, number];
  relativeSpeedMs: number;
  distanceM: number;
  ttcS: number;
  riskLevel: ConflictRiskLevel;
  category: ConflictCategory;
  lifecycle: ConflictLifecycle;
  relatedLocationId: string;
}

function classifyCategory(
  a: MobilityAgent,
  b: MobilityAgent,
  nearIntersection: boolean
): ConflictCategory {
  const types = new Set([a.type, b.type]);
  if (types.has("pedestrian")) return "VEHICLE_TO_PEDESTRIAN";
  if (types.has("bicycle")) return "VEHICLE_TO_CYCLIST";
  if (types.has("scooter")) return "VEHICLE_TO_SCOOTER";
  if (nearIntersection) return "INTERSECTION_CROSSING";
  return "VEHICLE_TO_VEHICLE";
}

function classifyRisk(
  ttcS: number,
  distanceM: number,
  t: ConflictThresholds
): ConflictRiskLevel {
  if (ttcS <= t.criticalTtcS || distanceM <= t.criticalDistM) return "CRITICAL";
  if (ttcS <= t.highTtcS || distanceM <= t.highDistM) return "HIGH";
  if (ttcS <= t.moderateTtcS || distanceM <= 6.5) return "MODERATE";
  return "LOW";
}

function nearestIntersectionLabel(x: number, z: number): string {
  const coords = [-175, -85, 0, 85, 175];
  let bestX = 0;
  let bestZ = 0;
  let minDist = Infinity;
  for (const gz of coords) {
    for (const gx of coords) {
      const d = Math.hypot(x - gx, z - gz);
      if (d < minDist) {
        minDist = d;
        bestX = gx;
        bestZ = gz;
      }
    }
  }
  return minDist <= 18 ? `NODE(${bestX},${bestZ})` : "SEGMENT";
}

export function computePairTtc(
  a: MobilityAgent,
  b: MobilityAgent
): { distanceM: number; relativeSpeedMs: number; ttcS: number } {
  const dx = b.position[0] - a.position[0];
  const dz = b.position[2] - a.position[2];
  const distanceM = Math.hypot(dx, dz);

  const vax = Math.sin(a.headingRad) * a.speedMs;
  const vaz = Math.cos(a.headingRad) * a.speedMs;
  const vbx = Math.sin(b.headingRad) * b.speedMs;
  const vbz = Math.cos(b.headingRad) * b.speedMs;

  const rvx = vbx - vax;
  const rvz = vbz - vaz;
  const relativeSpeedMs = Math.hypot(rvx, rvz);

  if (distanceM < 0.05) {
    return { distanceM: 0.05, relativeSpeedMs, ttcS: 0 };
  }

  // Closing rate along line-of-sight vector (positive when approaching)
  const closingRate = -(dx * rvx + dz * rvz) / distanceM;
  if (closingRate <= 0.25) {
    return { distanceM, relativeSpeedMs, ttcS: Infinity };
  }

  return {
    distanceM,
    relativeSpeedMs,
    ttcS: distanceM / closingRate,
  };
}

/**
 * Spatial hash grid proximity & TTC conflict detector with event deduplication
 * and DETECTED -> MONITORING -> RESOLVED lifecycle.
 */
export function detectSpatialConflicts(params: {
  agents: MobilityAgent[];
  existingConflicts: ConflictEvent[];
  simTimeS: number;
  thresholds?: ConflictThresholds;
}): {
  conflicts: ConflictEvent[];
  newEventsCount: number;
} {
  const {
    agents,
    existingConflicts,
    simTimeS,
    thresholds = DEFAULT_CONFLICT_THRESHOLDS,
  } = params;

  const cellSize = thresholds.cellSizeM;
  const grid = new Map<string, MobilityAgent[]>();

  const activeAgents = agents.filter(
    (a) =>
      a.state !== "PARKING" &&
      a.state !== "ARRIVED" &&
      a.speedMs > 0.2
  );

  for (const agent of activeAgents) {
    const cx = Math.floor(agent.position[0] / cellSize);
    const cz = Math.floor(agent.position[2] / cellSize);
    const key = `${cx},${cz}`;
    const list = grid.get(key) ?? [];
    list.push(agent);
    grid.set(key, list);
  }

  const activePairs = new Map<
    string,
    {
      a: MobilityAgent;
      b: MobilityAgent;
      distanceM: number;
      relativeSpeedMs: number;
      ttcS: number;
      riskLevel: ConflictRiskLevel;
      category: ConflictCategory;
      locationId: string;
    }
  >();

  for (const agent of activeAgents) {
    const cx = Math.floor(agent.position[0] / cellSize);
    const cz = Math.floor(agent.position[2] / cellSize);

    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -1; oz <= 1; oz++) {
        const neighbors = grid.get(`${cx + ox},${cz + oz}`);
        if (!neighbors) continue;

        for (const other of neighbors) {
          if (other.id <= agent.id) continue;
          if (agent.type === "pedestrian" && other.type === "pedestrian") {
            continue;
          }

          const { distanceM, relativeSpeedMs, ttcS } = computePairTtc(agent, other);
          if (distanceM > thresholds.maxDetectionDistM) continue;
          if (!Number.isFinite(ttcS) || ttcS > 8.0) continue;

          // Ignore harmless same-lane car-following if well spaced
          const headingDiff = Math.abs(
            ((agent.headingRad - other.headingRad + Math.PI) % (Math.PI * 2)) - Math.PI
          );
          const sameDirection = headingDiff < 0.35;
          if (
            sameDirection &&
            agent.type === other.type &&
            ttcS > thresholds.highTtcS &&
            distanceM > thresholds.highDistM
          ) {
            continue;
          }

          const midX = (agent.position[0] + other.position[0]) / 2;
          const midZ = (agent.position[2] + other.position[2]) / 2;
          const locationId = nearestIntersectionLabel(midX, midZ);
          const nearIntersection = locationId !== "SEGMENT";
          const riskLevel = classifyRisk(ttcS, distanceM, thresholds);
          const category = classifyCategory(agent, other, nearIntersection);
          const pairKey = `${agent.id}|${other.id}`;

          activePairs.set(pairKey, {
            a: agent,
            b: other,
            distanceM,
            relativeSpeedMs,
            ttcS,
            riskLevel,
            category,
            locationId,
          });
        }
      }
    }
  }

  let newEventsCount = 0;
  const updatedList: ConflictEvent[] = [];
  const handledKeys = new Set<string>();

  for (const prev of existingConflicts) {
    if (prev.lifecycle === "RESOLVED") {
      updatedList.push(prev);
      continue;
    }

    const active = activePairs.get(prev.pairKey);
    if (active) {
      handledKeys.add(prev.pairKey);
      updatedList.push({
        ...prev,
        lifecycle: "MONITORING",
        lastUpdatedSimS: simTimeS,
        position: [
          (active.a.position[0] + active.b.position[0]) / 2,
          0.3,
          (active.a.position[2] + active.b.position[2]) / 2,
        ],
        relativeSpeedMs: Number(active.relativeSpeedMs.toFixed(2)),
        distanceM: Number(active.distanceM.toFixed(2)),
        ttcS: Number(active.ttcS.toFixed(2)),
        riskLevel: active.riskLevel,
      });
    } else {
      updatedList.push({
        ...prev,
        lifecycle: "RESOLVED",
        lastUpdatedSimS: simTimeS,
      });
    }
  }

  let seq = existingConflicts.length + 1;
  for (const [pairKey, hit] of activePairs.entries()) {
    if (handledKeys.has(pairKey)) continue;
    newEventsCount += 1;
    updatedList.unshift({
      id: `CNF-${String(seq++).padStart(4, "0")}`,
      pairKey,
      timestampSimS: simTimeS,
      lastUpdatedSimS: simTimeS,
      agentIds: [hit.a.id, hit.b.id],
      agentTypes: [hit.a.type, hit.b.type],
      position: [
        (hit.a.position[0] + hit.b.position[0]) / 2,
        0.3,
        (hit.a.position[2] + hit.b.position[2]) / 2,
      ],
      relativeSpeedMs: Number(hit.relativeSpeedMs.toFixed(2)),
      distanceM: Number(hit.distanceM.toFixed(2)),
      ttcS: Number(hit.ttcS.toFixed(2)),
      riskLevel: hit.riskLevel,
      category: hit.category,
      lifecycle: "DETECTED",
      relatedLocationId: hit.locationId,
    });
  }

  return {
    conflicts: updatedList.slice(0, 120),
    newEventsCount,
  };
}
