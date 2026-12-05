import type { IntersectionSignal } from "../../world/IntersectionSystem";
import type { ParkingZone } from "../../world/ParkingInfrastructure";
import type { MobilityAgent } from "../agents/AgentTypes";
import type { ConflictEvent } from "../conflicts/ConflictDetection";

export interface EmissionConfig {
  distanceGPerKm: Record<string, number>;
  idleGPerSec: Record<string, number>;
}

/**
 * Documented simulation emission factors (not real environmental measurements).
 */
export const DEFAULT_EMISSION_CONFIG: EmissionConfig = {
  distanceGPerKm: {
    car: 165,
    motorcycle: 85,
    bus: 680,
    delivery: 210,
    emergency: 230,
    bicycle: 0,
    scooter: 0,
    pedestrian: 0,
  },
  idleGPerSec: {
    car: 0.65,
    motorcycle: 0.25,
    bus: 1.9,
    delivery: 0.85,
    emergency: 0.9,
    bicycle: 0,
    scooter: 0,
    pedestrian: 0,
  },
};

export interface MobilityKPIs {
  avgTravelTimeS: number;
  avgWaitingTimeS: number;
  avgVehicleSpeedKmh: number;
  congestionIndex: number;
  avgQueueLength: number;
  throughputArrivals: number;
  completedTripsCount: number;
  activeTripsCount: number;
  parkedCount: number;
  blockedCount: number;
  parkingOccupancyPct: number;
  avgParkingSearchTimeS: number;
  illegalParkingCount: number;
  illegalParkingRatePct: number;
  cyclingNetworkUsagePct: number;
  pedestrianWaitingTimeS: number;
  conflictEvents: number;
  estimatedCo2Kg: number;
  softMobilitySharePct: number;
  methodologyNote: string;
}

export interface ComparisonDelta {
  speedDeltaPct: number;
  waitingDeltaPct: number;
  illegalParkingDelta: number;
  conflictDelta: number;
  co2DeltaPct: number;
}

export interface ComparisonReport {
  traditional: MobilityKPIs;
  scenario: MobilityKPIs;
  scenarioName: string;
  ticksRun: number;
  deltas: ComparisonDelta;
  explanation: string;
}

export function computeMobilityKPIs(params: {
  agents: MobilityAgent[];
  signals: IntersectionSignal[];
  parkingZones: ParkingZone[];
  conflicts?: ConflictEvent[];
  conflictEvents: number;
  throughputArrivals: number;
  emissionConfig?: EmissionConfig;
}): MobilityKPIs {
  const {
    agents,
    signals,
    parkingZones,
    conflicts,
    conflictEvents,
    throughputArrivals,
    emissionConfig = DEFAULT_EMISSION_CONFIG,
  } = params;

  const vehicles = agents.filter((a) => a.type !== "pedestrian");
  const pedestrians = agents.filter((a) => a.type === "pedestrian");
  const cyclists = agents.filter(
    (a) => a.type === "bicycle" || a.type === "scooter"
  );

  const completedDurations = vehicles.flatMap((v) => v.completedTripDurationsS);
  const completedTripsCount = completedDurations.length;
  const activeTrips = vehicles.filter(
    (v) => v.state === "TRAVELLING" || v.state === "WAITING" || v.state === "REROUTING"
  );
  const parkedCount = vehicles.filter((v) => v.state === "PARKING").length;
  const blockedCount = vehicles.filter((v) => v.state === "BLOCKED").length;

  // Use completed trip durations when available to avoid biasing with incomplete trips
  const avgTravel =
    completedDurations.length > 0
      ? completedDurations.reduce((sum, d) => sum + d, 0) / completedDurations.length
      : activeTrips.reduce((sum, a) => sum + a.travelTimeS, 0) /
        Math.max(1, activeTrips.length);

  const avgWait =
    vehicles.reduce((sum, a) => sum + a.waitingTimeS, 0) /
    Math.max(1, vehicles.length);
  const totalDistM = vehicles.reduce((sum, a) => sum + a.distanceM, 0);
  const totalTimeS = vehicles.reduce(
    (sum, a) => sum + Math.max(1, a.travelTimeS),
    0
  );
  const avgSpeedKmh = totalDistM > 0 ? (totalDistM / totalTimeS) * 3.6 : 0;

  // Congestion index = actual travel time / free-flow travel time (10.5 m/s nominal)
  const freeFlowTimeS = totalDistM / 10.5;
  const congestionIndex =
    freeFlowTimeS > 1 ? Number((totalTimeS / freeFlowTimeS).toFixed(2)) : 1.0;

  const avgQueueLength =
    signals.reduce((sum, s) => sum + s.nsQueue + s.ewQueue, 0) /
    Math.max(1, signals.length);

  const totalCap = parkingZones.reduce((sum, p) => sum + p.capacity, 0);
  const totalOcc = parkingZones.reduce((sum, p) => sum + p.occupied, 0);
  const parkingOccupancyPct = totalCap > 0 ? (totalOcc / totalCap) * 100 : 0;

  const parkers = vehicles.filter((a) => a.targetParkingId);
  const avgSearchS =
    parkers.reduce((sum, a) => sum + a.parkingSearchTimeS, 0) /
    Math.max(1, parkers.length);

  const illegalParkingCount = agents.filter((a) => a.illegalParkFlag).length;
  const illegalParkingRatePct =
    (illegalParkingCount / Math.max(1, throughputArrivals + parkers.length)) *
    100;

  const totalCyclistDist = cyclists.reduce((sum, c) => sum + c.distanceM, 0);
  const totalBikeLaneDist = cyclists.reduce((sum, c) => sum + c.usedBikeLaneM, 0);
  const cyclingNetworkUsagePct =
    totalCyclistDist > 0 ? (totalBikeLaneDist / totalCyclistDist) * 100 : 0;

  const pedWaitS =
    pedestrians.reduce((sum, p) => sum + p.waitingTimeS, 0) /
    Math.max(1, pedestrians.length);

  let co2Grams = 0;
  for (const a of agents) {
    const distFactor = emissionConfig.distanceGPerKm[a.type] ?? 0;
    const idleFactor = emissionConfig.idleGPerSec[a.type] ?? 0;
    co2Grams += (a.distanceM / 1000) * distFactor + a.idleTimeS * idleFactor;
  }

  const softCount = agents.filter(
    (a) => a.type === "bicycle" || a.type === "scooter" || a.type === "pedestrian"
  ).length;
  const softMobilitySharePct = (softCount / Math.max(1, agents.length)) * 100;

  const uniqueConflictCount = conflicts ? conflicts.length : conflictEvents;

  return {
    avgTravelTimeS: Number(avgTravel.toFixed(1)),
    avgWaitingTimeS: Number(avgWait.toFixed(1)),
    avgVehicleSpeedKmh: Number(avgSpeedKmh.toFixed(1)),
    congestionIndex,
    avgQueueLength: Number(avgQueueLength.toFixed(1)),
    throughputArrivals,
    completedTripsCount,
    activeTripsCount: activeTrips.length,
    parkedCount,
    blockedCount,
    parkingOccupancyPct: Number(parkingOccupancyPct.toFixed(1)),
    avgParkingSearchTimeS: Number(avgSearchS.toFixed(1)),
    illegalParkingCount,
    illegalParkingRatePct: Number(illegalParkingRatePct.toFixed(1)),
    cyclingNetworkUsagePct: Number(cyclingNetworkUsagePct.toFixed(1)),
    pedestrianWaitingTimeS: Number(pedWaitS.toFixed(1)),
    conflictEvents: uniqueConflictCount,
    estimatedCo2Kg: Number((co2Grams / 1000).toFixed(2)),
    softMobilitySharePct: Number(softMobilitySharePct.toFixed(1)),
    methodologyNote:
      "Indicateurs calculés uniquement depuis les états et trajets simulés (CO₂ estimé par facteurs configurables).",
  };
}
