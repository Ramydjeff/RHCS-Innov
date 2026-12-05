import type { AssetStatus } from "../../assets/asset.types";
import type { ParkingCategory, ParkingZone } from "../../world/ParkingInfrastructure";
import type { MobilityAgent } from "../agents/AgentTypes";

function computeZoneStatus(occupied: number, capacity: number): AssetStatus {
  if (capacity <= 0) return "critical";
  const ratio = occupied / capacity;
  if (ratio >= 0.95) return "critical";
  if (ratio >= 0.75) return "warning";
  return "operational";
}

export const ParkingManager = {
  syncConsistency(zone: ParkingZone): ParkingZone {
    const capacity = Math.max(0, zone.capacity);
    const occupied = Math.max(0, Math.min(capacity, zone.occupied));
    const available = Math.max(0, capacity - occupied);
    return {
      ...zone,
      capacity,
      occupied,
      available,
      status: computeZoneStatus(occupied, capacity),
    };
  },

  allocateSpace(
    zones: ParkingZone[],
    parkingId: string,
    category: ParkingCategory
  ): { allocated: boolean; zone: ParkingZone | null } {
    const idx = zones.findIndex((p) => p.parking_id === parkingId);
    if (idx === -1) return { allocated: false, zone: null };
    const pz = zones[idx];
    if (pz.type !== category || pz.available <= 0 || pz.occupied >= pz.capacity) {
      return { allocated: false, zone: pz };
    }
    pz.occupied += 1;
    pz.available = Math.max(0, pz.capacity - pz.occupied);
    pz.status = computeZoneStatus(pz.occupied, pz.capacity);
    return { allocated: true, zone: pz };
  },

  releaseSpace(zones: ParkingZone[], parkingId: string | undefined): void {
    if (!parkingId) return;
    const pz = zones.find((p) => p.parking_id === parkingId);
    if (!pz) return;
    if (pz.occupied > 0) {
      pz.occupied -= 1;
    }
    pz.available = Math.max(0, pz.capacity - pz.occupied);
    pz.status = computeZoneStatus(pz.occupied, pz.capacity);
  },

  findBestAlternative(
    zones: ParkingZone[],
    category: ParkingCategory,
    x: number,
    z: number,
    excludeId?: string
  ): ParkingZone | null {
    const candidates = zones.filter(
      (p) =>
        p.type === category &&
        p.parking_id !== excludeId &&
        p.available > 0 &&
        p.occupied < p.capacity
    );
    if (candidates.length === 0) return null;
    let best = candidates[0];
    let bestDist = Math.hypot(best.position[0] - x, best.position[2] - z);
    for (const c of candidates) {
      const d = Math.hypot(c.position[0] - x, c.position[2] - z);
      if (d < bestDist) {
        best = c;
        bestDist = d;
      }
    }
    return best;
  },

  /**
   * Advances illegal parking lifecycle:
   * DETECTED (0-4s) -> REPORTED (4-9s) -> INTERVENTION (9-15s) -> CLEARED (>=15s).
   */
  stepIllegalParkingLifecycle(
    agent: MobilityAgent,
    zones: ParkingZone[],
    dt: number
  ): { cleared: boolean } {
    if (!agent.illegalParkFlag) return { cleared: false };
    agent.illegalTimerS += dt;
    if (agent.illegalTimerS >= 15) {
      agent.illegalParkingStage = "CLEARED";
      agent.illegalParkFlag = false;
      agent.illegalTimerS = 0;
      if (agent.targetParkingId) {
        const pz = zones.find((p) => p.parking_id === agent.targetParkingId);
        if (pz && pz.illegalCount > 0) pz.illegalCount -= 1;
      }
      return { cleared: true };
    }
    if (agent.illegalTimerS >= 9) {
      agent.illegalParkingStage = "INTERVENTION";
    } else if (agent.illegalTimerS >= 4) {
      agent.illegalParkingStage = "REPORTED";
    } else {
      agent.illegalParkingStage = "DETECTED";
    }
    return { cleared: false };
  },
};
