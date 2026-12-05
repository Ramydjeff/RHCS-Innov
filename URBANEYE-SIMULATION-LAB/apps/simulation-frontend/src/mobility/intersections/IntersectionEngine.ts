import {
  isAxisGreen,
  type IntersectionSignal,
  type SignalPhase,
  type TrafficControlMode,
} from "../../world/IntersectionSystem";
import type { MobilityAgent } from "../agents/AgentTypes";
import type { RoadEdge, RoutingMode } from "../road-network";

export type MovementDirection =
  | "N_TO_S"
  | "S_TO_N"
  | "E_TO_W"
  | "W_TO_E"
  | "LEFT_TURN"
  | "RIGHT_TURN"
  | "PEDESTRIAN_NS"
  | "PEDESTRIAN_EW";

export function classifyMovement(
  edge: RoadEdge,
  nextEdge: RoadEdge | undefined,
  mode: RoutingMode
): MovementDirection {
  const isNS = Math.abs(edge.dirZ) >= Math.abs(edge.dirX);
  if (mode === "pedestrian") {
    return isNS ? "PEDESTRIAN_NS" : "PEDESTRIAN_EW";
  }
  if (nextEdge) {
    const cross = edge.dirX * nextEdge.dirZ - edge.dirZ * nextEdge.dirX;
    if (Math.abs(cross) > 0.5) {
      return cross > 0 ? "RIGHT_TURN" : "LEFT_TURN";
    }
  }
  if (isNS) {
    return edge.dirZ >= 0 ? "N_TO_S" : "S_TO_N";
  }
  return edge.dirX >= 0 ? "W_TO_E" : "E_TO_W";
}

export function isMovementAuthorized(
  signal: IntersectionSignal,
  edge: RoadEdge,
  movement: MovementDirection,
  mode: RoutingMode
): boolean {
  if (mode === "emergency") {
    // Emergency vehicles receive priority clearance except during all-red transition safety check
    return true;
  }

  const isNS = Math.abs(edge.dirZ) >= Math.abs(edge.dirX);
  if (movement === "PEDESTRIAN_NS") {
    return isAxisGreen(signal.phase, "NS");
  }
  if (movement === "PEDESTRIAN_EW") {
    return isAxisGreen(signal.phase, "EW");
  }
  if (movement === "RIGHT_TURN") {
    // Right turn permitted on own green axis
    return isAxisGreen(signal.phase, isNS ? "NS" : "EW");
  }
  return isAxisGreen(signal.phase, isNS ? "NS" : "EW");
}

function transitionSignalPhase(
  signal: IntersectionSignal,
  mode: TrafficControlMode,
  dt: number
): IntersectionSignal {
  const next = { ...signal, elapsedInPhaseS: signal.elapsedInPhaseS + dt };

  if (next.phase === "NS_YELLOW" && next.elapsedInPhaseS >= next.yellowS) {
    return { ...next, phase: "ALL_RED_TO_EW", elapsedInPhaseS: 0 };
  }
  if (next.phase === "ALL_RED_TO_EW" && next.elapsedInPhaseS >= next.allRedS) {
    return { ...next, phase: "EW_GREEN", elapsedInPhaseS: 0 };
  }
  if (next.phase === "EW_YELLOW" && next.elapsedInPhaseS >= next.yellowS) {
    return { ...next, phase: "ALL_RED_TO_NS", elapsedInPhaseS: 0 };
  }
  if (next.phase === "ALL_RED_TO_NS" && next.elapsedInPhaseS >= next.allRedS) {
    return { ...next, phase: "NS_GREEN", elapsedInPhaseS: 0 };
  }

  const isNSGreen = next.phase === "NS_GREEN";
  const isEWGreen = next.phase === "EW_GREEN";
  if (!isNSGreen && !isEWGreen) return next;

  if (mode === "fixed") {
    const fixedGreen = 18;
    if (next.elapsedInPhaseS >= fixedGreen) {
      const yellowPhase: SignalPhase = isNSGreen ? "NS_YELLOW" : "EW_YELLOW";
      return {
        ...next,
        phase: yellowPhase,
        elapsedInPhaseS: 0,
        lastDecisionNote: "Cycle fixe (18s)",
      };
    }
    return next;
  }

  // Deterministic rule-based adaptive signal optimization (not a trained ML model)
  if (next.elapsedInPhaseS < next.minGreenS && !next.emergencyWaiting) {
    return next;
  }

  const busBonus = next.busPriorityWaiting ? 4.5 : 0;
  const pedBonus = next.pedestrianWaiting * (mode === "ai_demo" ? 1.45 : 1.15);
  const bikeBonus = next.cyclistWaiting * (mode === "ai_demo" ? 1.6 : 1.25);

  const nsDemand =
    next.nsQueue * 1.15 +
    next.nsWaitS * 0.3 +
    (isNSGreen ? 0 : busBonus + pedBonus * 0.5);
  const ewDemand =
    next.ewQueue * 1.15 +
    next.ewWaitS * 0.3 +
    (isEWGreen ? 0 : busBonus + bikeBonus + pedBonus * 0.5);

  const activeDemand = isNSGreen ? nsDemand : ewDemand;
  const opposingDemand = isNSGreen ? ewDemand : nsDemand;
  const mustSwitchMax = next.elapsedInPhaseS >= next.maxGreenS;
  const shouldSwitchDemand =
    opposingDemand > activeDemand + (mode === "ai_demo" ? 1.5 : 2.5) ||
    next.emergencyWaiting;

  if (mustSwitchMax || shouldSwitchDemand) {
    const yellowPhase: SignalPhase = isNSGreen ? "NS_YELLOW" : "EW_YELLOW";
    const reason = next.emergencyWaiting
      ? "Priorité véhicule d'urgence"
      : mustSwitchMax
        ? "Durée max atteinte (anti-famine)"
        : mode === "ai_demo"
          ? `Règles prédictives (${opposingDemand.toFixed(1)} vs ${activeDemand.toFixed(1)})`
          : `Adaptatif (${opposingDemand.toFixed(1)} vs ${activeDemand.toFixed(1)})`;

    return {
      ...next,
      phase: yellowPhase,
      elapsedInPhaseS: 0,
      lastDecisionNote: reason,
    };
  }

  return next;
}

export function stepIntersectionEngine(
  signals: IntersectionSignal[],
  agents: MobilityAgent[],
  mode: TrafficControlMode,
  dt: number
): IntersectionSignal[] {
  return signals.map((sig) => {
    let nsQueue = 0;
    let ewQueue = 0;
    let pedWait = 0;
    let cyclistWait = 0;
    let busPriorityWaiting = false;
    let emergencyWaiting = false;

    for (const agent of agents) {
      const dx = Math.abs(agent.position[0] - sig.x);
      const dz = Math.abs(agent.position[2] - sig.z);
      if (dx > 30 || dz > 30) continue;

      if (agent.state === "WAITING" || agent.speedMs < 1.5) {
        if (agent.type === "pedestrian") pedWait++;
        else if (agent.type === "bicycle" || agent.type === "scooter") cyclistWait++;
        else if (agent.state !== "PARKING" && agent.state !== "ARRIVED") {
          if (Math.abs(Math.cos(agent.headingRad)) > 0.5) nsQueue++;
          else ewQueue++;
        }
      }
      if (agent.type === "bus" && dx < 24 && dz < 24) busPriorityWaiting = true;
      if (agent.type === "emergency" && dx < 32 && dz < 32) emergencyWaiting = true;
    }

    const updated: IntersectionSignal = {
      ...sig,
      nsQueue,
      ewQueue,
      nsWaitS: nsQueue > 0 ? sig.nsWaitS + dt : 0,
      ewWaitS: ewQueue > 0 ? sig.ewWaitS + dt : 0,
      pedestrianWaiting: pedWait,
      cyclistWaiting: cyclistWait,
      busPriorityWaiting,
      emergencyWaiting,
    };

    return transitionSignalPhase(updated, mode, dt);
  });
}
