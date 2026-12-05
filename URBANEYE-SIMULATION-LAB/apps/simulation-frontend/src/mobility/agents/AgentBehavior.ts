import type { UrbanProblem } from "../../madina/types";
import type { IntersectionSignal } from "../../world/IntersectionSystem";
import type { MobilityScenarioConfig } from "../../world/MobilityInfrastructure";
import type { ParkingCategory, ParkingZone } from "../../world/ParkingInfrastructure";
import {
  classifyMovement,
  isMovementAuthorized,
} from "../intersections/IntersectionEngine";
import { ParkingManager } from "../parking/ParkingManager";
import { computeIdmStep } from "../physics/CarFollowing";
import {
  computeSafeStoppingDistance,
  getDynamicsForMode,
} from "../physics/VehicleDynamics";
import {
  nearestNodeId,
  type RoadEdge,
  type RoadNode,
} from "../road-network";
import {
  buildEdgeCongestionMap,
  findAdaptivePath,
  isEdgeAccessible,
  routeHasClosedEdge,
} from "../routing/AdaptiveRouting";
import type { MobilityAgent } from "./AgentTypes";

export type MobilityEventKind =
  | "PARKING_FULL"
  | "ILLEGAL_PARKING"
  | "ILLEGAL_PARKING_CLEARED"
  | "TRAFFIC_CONGESTION"
  | "BIKE_LANE_BLOCKED"
  | "SIDEWALK_BLOCKED"
  | "BUS_DELAY"
  | "ROAD_CLOSED"
  | "REROUTING"
  | "BLOCKED_PERSISTENT"
  | "PARKING_OVERFLOW";

export interface MobilitySimEvent {
  id: string;
  simTimeS: number;
  kind: MobilityEventKind;
  targetId: string;
  position: [number, number, number];
  severity: "warning" | "critical";
  source: string;
  summary: string;
}

const MAX_EDGE_HOPS = 6;
const STOP_LINE_OFFSET_M = 8.5;

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function isMotorizedMode(type: MobilityAgent["type"]): boolean {
  return (
    type === "car" ||
    type === "motorcycle" ||
    type === "bus" ||
    type === "delivery" ||
    type === "emergency"
  );
}

function laneLateralOffset(agent: MobilityAgent, edge: RoadEdge): number {
  const baseHalf = edge.roadType === "main" ? 9 : 6;
  if (agent.type === "pedestrian") return baseHalf + 2.2;
  if (agent.type === "bicycle" || agent.type === "scooter") {
    return edge.hasProtectedBikeLane ? baseHalf - 1.2 : baseHalf - 2.0;
  }
  if (agent.type === "bus" || agent.type === "delivery") return 3.2;
  return 2.4;
}

function agentParkingCategory(agent: MobilityAgent): ParkingCategory | null {
  if (agent.type === "car") return "car";
  if (agent.type === "motorcycle") return "motorcycle";
  if (agent.type === "bicycle") return "bicycle";
  if (agent.type === "scooter") return "scooter";
  if (agent.type === "delivery") return "delivery";
  return null;
}

export function stepMobilityAgents(params: {
  agents: MobilityAgent[];
  nodes: Record<string, RoadNode>;
  edges: RoadEdge[];
  signals: IntersectionSignal[];
  parkingZones: ParkingZone[];
  config: MobilityScenarioConfig;
  simTimeS: number;
  dt: number;
  rng: () => number;
  hazards?: UrbanProblem[];
  hazardsMitigated?: boolean;
}): {
  agents: MobilityAgent[];
  parkingZones: ParkingZone[];
  events: MobilitySimEvent[];
  arrivalsDelta: number;
} {
  const { nodes, edges, signals, simTimeS, dt, rng, hazards, hazardsMitigated } = params;
  if (dt <= 0 || Object.keys(nodes).length === 0) {
    return {
      agents: params.agents,
      parkingZones: params.parkingZones,
      events: [],
      arrivalsDelta: 0,
    };
  }

  const parkingZones = params.parkingZones.map((p) =>
    ParkingManager.syncConsistency({ ...p })
  );
  const events: MobilitySimEvent[] = [];
  let arrivalsDelta = 0;

  const edgeLookup = new Map<string, RoadEdge>();
  for (const e of edges) {
    edgeLookup.set(`${e.from}->${e.to}`, e);
  }
  const signalByNode = new Map<string, IntersectionSignal>();
  for (const s of signals) {
    signalByNode.set(s.nodeId, s);
  }
  const nodeIds = Object.keys(nodes);
  const congestionMap = buildEdgeCongestionMap(params.agents, edges);

  // Build spatial lead-vehicle index per directed edge for IDM car-following
  const motorizedByEdge = new Map<
    string,
    { id: string; progress: number; speedMs: number; lengthM: number }[]
  >();
  for (const a of params.agents) {
    if (!isMotorizedMode(a.type)) continue;
    if (a.state === "PARKING" || a.state === "ARRIVED" || a.state === "INCIDENT" || a.state === "BLOCKED") {
      continue;
    }
    const fId = a.route[a.routeIndex];
    const tId = a.route[a.routeIndex + 1];
    if (!fId || !tId) continue;
    const key = `${fId}->${tId}`;
    const bucket = motorizedByEdge.get(key) ?? [];
    bucket.push({
      id: a.id,
      progress: a.edgeProgressM,
      speedMs: a.speedMs,
      lengthM: getDynamicsForMode(a.type).lengthM,
    });
    motorizedByEdge.set(key, bucket);
  }
  motorizedByEdge.forEach((bucket) => bucket.sort((a, b) => b.progress - a.progress));

  const assignNewTrip = (agent: MobilityAgent) => {
    const currNodeId = nearestNodeId(nodes, agent.position[0], agent.position[2]);
    let nextGoal = nodeIds[Math.floor(rng() * nodeIds.length)];
    if (nextGoal === currNodeId && nodeIds.length > 1) {
      nextGoal = nodeIds[(nodeIds.indexOf(currNodeId) + 5) % nodeIds.length];
    }
    const cat = agentParkingCategory(agent);
    if (cat) {
      const zMatch = parkingZones.filter((p) => p.type === cat);
      if (zMatch.length > 0) {
        const pick = zMatch[Math.floor(rng() * zMatch.length)];
        agent.targetParkingId = pick.parking_id;
        nextGoal = nearestNodeId(nodes, pick.position[0], pick.position[2]);
      }
    }
    const newRoute = findAdaptivePath({
      nodes,
      edges,
      startId: currNodeId,
      goalId: nextGoal,
      mode: agent.type,
      congestionMap,
    });
    agent.route = newRoute.length > 1 ? newRoute : [currNodeId];
    agent.routeIndex = 0;
    agent.edgeProgressM = 0;
    agent.tripPhase = "ROUTE_TRAVELLING";
    agent.state = "TRAVELLING";
    agent.currentTripStartS = simTimeS;
    agent.blockedDurationS = 0;
  };

  const nextAgents = params.agents.map((orig) => {
    const agent = { ...orig };
    const dyn = getDynamicsForMode(agent.type);

    // 1. Handle Illegal Parking Lifecycle: DETECTED -> REPORTED -> INTERVENTION -> CLEARED
    if (agent.illegalParkFlag) {
      agent.speedMs = 0;
      agent.accelMs2 = 0;
      agent.isBraking = false;
      agent.waitingTimeS += dt;
      agent.idleTimeS += dt;
      const { cleared } = ParkingManager.stepIllegalParkingLifecycle(
        agent,
        parkingZones,
        dt
      );
      if (cleared) {
        agent.tripPhase = "TRIP_COMPLETED";
        agent.tripCompletedCount += 1;
        arrivalsDelta += 1;
        agent.completedTripDurationsS = [
          ...agent.completedTripDurationsS,
          Math.max(1, simTimeS - agent.currentTripStartS),
        ];
        if (events.length < 5) {
          events.push({
            id: `MOB-${simTimeS}-CLR-${agent.id}`,
            simTimeS,
            kind: "ILLEGAL_PARKING_CLEARED",
            targetId: agent.id,
            position: agent.position,
            severity: "warning",
            source: "PATROL-01",
            summary: `Intervention clôturée : ${agent.id} dégagé`,
          });
        }
        assignNewTrip(agent);
      }
      return agent;
    }

    // 2. Handle Parked / Arrived Dwell -> Departure
    if (agent.state === "PARKING" || agent.state === "ARRIVED") {
      agent.parkedTimerS += dt;
      agent.speedMs = 0;
      agent.accelMs2 = 0;
      agent.isBraking = false;
      if (agent.parkedTimerS >= 12) {
        if (agent.targetParkingId) {
          ParkingManager.releaseSpace(parkingZones, agent.targetParkingId);
        }
        agent.parkedTimerS = 0;
        agent.tripPhase = "DEPARTURE";
        assignNewTrip(agent);
      }
      return agent;
    }

    const fromId = agent.route[agent.routeIndex];
    const toId = agent.route[agent.routeIndex + 1];
    const edge = fromId && toId ? edgeLookup.get(`${fromId}->${toId}`) : undefined;

    // 3. Destination reached (or missing edge) -> Parking & Trip Completion Lifecycle
    if (!edge) {
      const cat = agentParkingCategory(agent);
      if (cat && agent.targetParkingId) {
        agent.tripPhase = "PARKING_SEARCH";
        const alloc = ParkingManager.allocateSpace(
          parkingZones,
          agent.targetParkingId,
          cat
        );

        if (alloc.allocated && alloc.zone) {
          agent.tripPhase = "TRIP_COMPLETED";
          agent.state = "PARKING";
          agent.speedMs = 0;
          agent.accelMs2 = 0;
          agent.isBraking = false;
          agent.tripCompletedCount += 1;
          arrivalsDelta += 1;
          agent.completedTripDurationsS = [
            ...agent.completedTripDurationsS,
            Math.max(1, simTimeS - agent.currentTripStartS),
          ];
          agent.position = [
            alloc.zone.position[0] + (rng() - 0.5) * 3,
            0.2,
            alloc.zone.position[2] + (rng() - 0.5) * 2,
          ];
          return agent;
        }

        // Parking saturated -> find nearest compatible alternative zone
        const alt = ParkingManager.findBestAlternative(
          parkingZones,
          cat,
          agent.position[0],
          agent.position[2],
          agent.targetParkingId
        );
        if (alt && agent.parkingSearchTimeS < 24 && fromId) {
          agent.parkingSearchTimeS += dt + 4;
          agent.reroutingCount += 1;
          const prevTarget = agent.targetParkingId;
          agent.targetParkingId = alt.parking_id;
          const altNode = nearestNodeId(nodes, alt.position[0], alt.position[2]);
          const reroute = findAdaptivePath({
            nodes,
            edges,
            startId: fromId,
            goalId: altNode,
            mode: agent.type,
            congestionMap,
          });
          if (reroute.length > 1) {
            agent.route = reroute;
            agent.routeIndex = 0;
            agent.edgeProgressM = 0;
            agent.state = "REROUTING";
            agent.tripPhase = "PARKING_SEARCH";
            if (alloc.zone) {
              alloc.zone.recommendation = `Saturé → rediriger vers ${alt.parking_id} (${alt.available} libres)`;
            }
            if (events.length < 5 && rng() < 0.3) {
              events.push({
                id: `MOB-${simTimeS}-${agent.id}`,
                simTimeS,
                kind: "PARKING_FULL",
                targetId: prevTarget,
                position: agent.position,
                severity: "warning",
                source: agent.id,
                summary: `${prevTarget} saturé — redirection vers ${alt.parking_id}`,
              });
            }
            return agent;
          }
        }

        // Overflow -> Illegal parking lifecycle (does NOT count as completed trip!)
        agent.illegalParkFlag = true;
        agent.illegalParkingStage = "DETECTED";
        agent.illegalTimerS = 0;
        agent.tripPhase = "ILLEGAL_PARKING";
        agent.state = "INCIDENT";
        agent.speedMs = 0;
        agent.accelMs2 = 0;
        if (alloc.zone) alloc.zone.illegalCount += 1;
        if (events.length < 5) {
          events.push({
            id: `MOB-${simTimeS}-ILL-${agent.id}`,
            simTimeS,
            kind: "ILLEGAL_PARKING",
            targetId: agent.id,
            position: agent.position,
            severity: "critical",
            source: "CAM-0001",
            summary: `Stationnement illégal ${agent.id} (${agent.type}) près de ${alloc.zone?.parking_id ?? "trottoir"}`,
          });
        }
        return agent;
      }

      // Pedestrian / Bus / Emergency destination reached -> completed trip
      agent.tripPhase = "TRIP_COMPLETED";
      agent.state = "ARRIVED";
      agent.speedMs = 0;
      agent.accelMs2 = 0;
      agent.tripCompletedCount += 1;
      arrivalsDelta += 1;
      agent.completedTripDurationsS = [
        ...agent.completedTripDurationsS,
        Math.max(1, simTimeS - agent.currentTripStartS),
      ];
      return agent;
    }

    // 4. Adaptive Rerouting & BLOCKED Recovery
    const needsClosureReroute = routeHasClosedEdge(
      agent.route,
      agent.routeIndex,
      edgeLookup,
      agent.type
    );
    const currentEdgeCongestion = congestionMap[`${fromId}->${toId}`] ?? 0;
    const canCooldownReroute = simTimeS - agent.lastRerouteSimTimeS >= 5;
    const needsCongestionReroute =
      agent.type !== "pedestrian" &&
      currentEdgeCongestion >= 0.75 &&
      canCooldownReroute &&
      agent.route.length - agent.routeIndex > 2;

    if (
      !isEdgeAccessible(edge, agent.type) ||
      needsClosureReroute ||
      needsCongestionReroute
    ) {
      const goalId = agent.route[agent.route.length - 1];
      // Preserve current progress if remaining on accessible edge, else reroute from current node
      const anchorNode = isEdgeAccessible(edge, agent.type) ? toId : fromId;
      const newPath = findAdaptivePath({
        nodes,
        edges,
        startId: anchorNode,
        goalId,
        mode: agent.type,
        congestionMap,
      });

      if (newPath.length > 1) {
        if (!isEdgeAccessible(edge, agent.type)) {
          agent.route = newPath;
          agent.routeIndex = 0;
          agent.edgeProgressM = 0;
        } else {
          agent.route = [fromId, ...newPath];
          agent.routeIndex = 0;
        }
        agent.state = "REROUTING";
        agent.reroutingCount += 1;
        agent.lastRerouteSimTimeS = simTimeS;
        agent.blockedDurationS = 0;
        if (needsClosureReroute && events.length < 5) {
          events.push({
            id: `MOB-${simTimeS}-RER-${agent.id}`,
            simTimeS,
            kind: "REROUTING",
            targetId: agent.id,
            position: agent.position,
            severity: "warning",
            source: "ROUTING",
            summary: `${agent.id} recalculé via A* (contournement route fermée)`,
          });
        }
      } else if (!isEdgeAccessible(edge, agent.type)) {
        agent.state = "BLOCKED";
        agent.speedMs = 0;
        agent.accelMs2 = 0;
        agent.blockedDurationS += dt;
        agent.closureTimeLostS += dt;
        agent.waitingTimeS += dt;
        agent.idleTimeS += dt;
        if (Math.abs(agent.blockedDurationS - 10) < dt && events.length < 5) {
          events.push({
            id: `MOB-${simTimeS}-BLK-${agent.id}`,
            simTimeS,
            kind: "BLOCKED_PERSISTENT",
            targetId: agent.id,
            position: agent.position,
            severity: "critical",
            source: "MONITOR",
            summary: `Blocage persistant ${agent.id} (${Math.round(agent.blockedDurationS)}s)`,
          });
        }
        return agent;
      }
    }

    // 5. Compute IDM longitudinal kinematics (lead vehicle + movement-aware signal stop line)
    const activeFromId = agent.route[agent.routeIndex];
    const activeToId = agent.route[agent.routeIndex + 1];
    const activeEdge = edgeLookup.get(`${activeFromId}->${activeToId}`) ?? edge;
    const nextNodeAfter = agent.route[agent.routeIndex + 2];
    const nextEdge = nextNodeAfter
      ? edgeLookup.get(`${activeToId}->${nextNodeAfter}`)
      : undefined;

    let minGapM: number | null = null;
    let leadSpeedMs = 0;

    if (isMotorizedMode(agent.type)) {
      const bucket = motorizedByEdge.get(`${activeFromId}->${activeToId}`);
      if (bucket) {
        const myIdx = bucket.findIndex((item) => item.id === agent.id);
        if (myIdx > 0) {
          const lead = bucket[myIdx - 1];
          const netGap = Math.max(
            0.05,
            lead.progress - agent.edgeProgressM - lead.lengthM
          );
          minGapM = netGap;
          leadSpeedMs = lead.speedMs;
        }
      }
    }

    // Check signal at approaching intersection node
    const signal = signalByNode.get(activeToId);
    const stopLineProgress = Math.max(0, activeEdge.lengthM - STOP_LINE_OFFSET_M);
    const distToStopLine = stopLineProgress - agent.edgeProgressM;
    if (signal && distToStopLine >= -0.5) {
      const movement = classifyMovement(activeEdge, nextEdge, agent.type);
      const authorized = isMovementAuthorized(
        signal,
        activeEdge,
        movement,
        agent.type
      );
      if (!authorized) {
        const safeBrakeDist = computeSafeStoppingDistance(
          agent.speedMs,
          dyn.comfortableDecelMs2
        );
        if (distToStopLine <= Math.max(22, safeBrakeDist + 6)) {
          const sigGap = Math.max(0.05, distToStopLine);
          if (minGapM === null || sigGap < minGapM) {
            minGapM = sigGap;
            leadSpeedMs = 0;
          }
        }
      }
    }

    // Check urban hazards & school crosswalks along current edge
    let hazardSpeedCapMs: number | null = null;
    if (hazards && hazards.length > 0 && isMotorizedMode(agent.type)) {
      const childrenCrossingWindow = hazardsMitigated && simTimeS % 12 < 7.5;
      for (const h of hazards) {
        const dx = h.position[0] - agent.position[0];
        const dz = h.position[2] - agent.position[2];
        const forwardDist = dx * activeEdge.dirX + dz * activeEdge.dirZ;
        const lateralDist = Math.abs(dx * activeEdge.rightX + dz * activeEdge.rightZ);
        if (lateralDist > 10.5) continue;

        if (h.type === "missing_school_crosswalk" && hazardsMitigated) {
          // Enforce 30 km/h (~8 m/s) near school zone & full stop before crosswalk when children cross
          if (forwardDist > -4 && forwardDist < 30) {
            hazardSpeedCapMs = Math.min(hazardSpeedCapMs ?? 99, 7.8);
          }
          if (childrenCrossingWindow && forwardDist >= 0.5 && forwardDist <= 28) {
            const cwGap = Math.max(0.05, forwardDist - 6.8);
            if (minGapM === null || cwGap < minGapM) {
              minGapM = cwGap;
              leadSpeedMs = 0;
            }
          }
        } else if (
          (h.type === "pothole" || h.type === "chaotic_speedbumps") &&
          forwardDist > -2 &&
          forwardDist < 18
        ) {
          if (!hazardsMitigated) {
            // Unfixed potholes / chaotic speedbumps force harsh braking
            const slowCap = h.type === "chaotic_speedbumps" ? 2.6 : 3.4;
            hazardSpeedCapMs = Math.min(hazardSpeedCapMs ?? 99, slowCap);
          } else if (h.type === "chaotic_speedbumps" && forwardDist < 12) {
            // Single normed painted speedbump gently calms traffic (~25 km/h)
            hazardSpeedCapMs = Math.min(hazardSpeedCapMs ?? 99, 6.9);
          }
        }
      }
    }

    const baseSpeedCap =
      agent.type === "car" || agent.type === "motorcycle" || agent.type === "delivery"
        ? Math.min(agent.maxSpeedMs, activeEdge.speedLimitMs)
        : agent.maxSpeedMs;
    const unprotectedPenalty =
      (agent.type === "bicycle" || agent.type === "scooter") &&
      !activeEdge.hasProtectedBikeLane
        ? 0.78
        : 1.0;
    const distToNode = activeEdge.lengthM - agent.edgeProgressM;
    const isActualTurn =
      nextEdge !== undefined &&
      activeEdge.dirX * nextEdge.dirX + activeEdge.dirZ * nextEdge.dirZ < 0.8;
    const cornerEase = isActualTurn && distToNode < 9 ? 0.76 : 1.0;
    const rawTargetSpeedMs = baseSpeedCap * unprotectedPenalty * cornerEase;
    const targetSpeedMs =
      hazardSpeedCapMs !== null
        ? Math.min(rawTargetSpeedMs, hazardSpeedCapMs)
        : rawTargetSpeedMs;

    const idm = computeIdmStep({
      currentSpeedMs: agent.speedMs,
      targetSpeedMs,
      gapM: minGapM,
      leadSpeedMs,
      params: dyn,
      dt,
    });

    agent.speedMs = idm.nextSpeedMs;
    agent.accelMs2 = idm.accelMs2;
    agent.isBraking = idm.isBraking;
    agent.travelTimeS += dt;
    if (currentEdgeCongestion >= 0.45) {
      agent.congestionExposureS += dt;
    }

    if (agent.speedMs < 0.35) {
      agent.state = "WAITING";
      agent.waitingTimeS += dt;
      agent.idleTimeS += dt;
      return agent;
    }

    // 6. Advance with continuous residual-distance traversal across edges
    agent.state = "TRAVELLING";
    let remainingStepM = agent.speedMs * dt;
    agent.distanceM += remainingStepM;
    if (
      (agent.type === "bicycle" || agent.type === "scooter") &&
      activeEdge.hasProtectedBikeLane
    ) {
      agent.usedBikeLaneM += remainingStepM;
    }

    let hops = 0;
    let curEdge = activeEdge;
    while (hops < MAX_EDGE_HOPS) {
      const f = agent.route[agent.routeIndex];
      const t = agent.route[agent.routeIndex + 1];
      const stepEdge = f && t ? edgeLookup.get(`${f}->${t}`) : undefined;
      if (!stepEdge || !isEdgeAccessible(stepEdge, agent.type)) break;
      curEdge = stepEdge;

      const availableOnEdge = stepEdge.lengthM - agent.edgeProgressM;
      if (remainingStepM < availableOnEdge) {
        agent.edgeProgressM += remainingStepM;
        remainingStepM = 0;
        break;
      }

      // Consume remainder of current edge and carry residual distance to next edge
      remainingStepM -= availableOnEdge;
      agent.edgeProgressM = 0;
      agent.routeIndex += 1;
      hops += 1;

      const nf = agent.route[agent.routeIndex];
      const nt = agent.route[agent.routeIndex + 1];
      const nextHopEdge = nf && nt ? edgeLookup.get(`${nf}->${nt}`) : undefined;
      if (!nextHopEdge) {
        // Reached destination node
        agent.edgeProgressM = 0;
        break;
      }
      if (!isEdgeAccessible(nextHopEdge, agent.type)) {
        // Stop cleanly at node boundary before closed edge
        agent.speedMs = 0;
        break;
      }
      curEdge = nextHopEdge;
    }

    // 7. Compute world XZ coordinates & smooth heading interpolation
    const finalFrom = nodes[agent.route[agent.routeIndex]] ?? nodes[activeFromId];
    const finalTo = nodes[agent.route[agent.routeIndex + 1]];
    if (finalFrom && finalTo) {
      const finalEdge = edgeLookup.get(`${finalFrom.id}->${finalTo.id}`) ?? curEdge;
      const lateral = laneLateralOffset(agent, finalEdge);
      const ratio = Math.min(1, agent.edgeProgressM / Math.max(0.1, finalEdge.lengthM));

      const targetHeading = Math.atan2(finalEdge.dirX, finalEdge.dirZ);
      const upcomingId = agent.route[agent.routeIndex + 2];
      const upcomingEdge = upcomingId
        ? edgeLookup.get(`${finalTo.id}->${upcomingId}`)
        : undefined;
      const remainingOnFinal = finalEdge.lengthM - agent.edgeProgressM;
      const blendedHeading =
        upcomingEdge && remainingOnFinal < 9
          ? lerpAngle(
              targetHeading,
              Math.atan2(upcomingEdge.dirX, upcomingEdge.dirZ),
              ((9 - remainingOnFinal) / 9) * 0.45
            )
          : targetHeading;

      agent.position = [
        finalFrom.x +
          finalEdge.dirX * finalEdge.lengthM * ratio +
          finalEdge.rightX * lateral,
        0.2,
        finalFrom.z +
          finalEdge.dirZ * finalEdge.lengthM * ratio +
          finalEdge.rightZ * lateral,
      ];
      agent.headingRad = lerpAngle(agent.headingRad, blendedHeading, 0.55);
    } else if (finalFrom) {
      agent.position = [finalFrom.x, 0.2, finalFrom.z];
    }

    return agent;
  });

  return {
    agents: nextAgents,
    parkingZones,
    events,
    arrivalsDelta,
  };
}
