import type {
  IntersectionSignal,
  TrafficControlMode,
} from "../../world/IntersectionSystem";
import type { MobilityAgent } from "../agents/AgentTypes";
import { stepIntersectionEngine } from "../intersections/IntersectionEngine";

export function stepTrafficController(
  signals: IntersectionSignal[],
  agents: MobilityAgent[],
  mode: TrafficControlMode,
  dt: number
): IntersectionSignal[] {
  return stepIntersectionEngine(signals, agents, mode, dt);
}
