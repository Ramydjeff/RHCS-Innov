import type { RoutingMode } from "../road-network";

export type AgentLifecycleState =
  | "SPAWNED"
  | "TRAVELLING"
  | "WAITING"
  | "PARKING"
  | "ARRIVED"
  | "BLOCKED"
  | "REROUTING"
  | "INCIDENT";

export type TripPhase =
  | "ROUTE_TRAVELLING"
  | "ROUTE_DESTINATION_REACHED"
  | "PARKING_SEARCH"
  | "PARKING_FOUND"
  | "PARKED"
  | "TRIP_COMPLETED"
  | "ILLEGAL_PARKING"
  | "DEPARTURE";

export type IllegalParkingStage =
  | "NONE"
  | "DETECTED"
  | "REPORTED"
  | "INTERVENTION"
  | "CLEARED";

export interface MobilityAgent {
  id: string;
  type: RoutingMode;
  state: AgentLifecycleState;
  tripPhase: TripPhase;
  position: [number, number, number];
  headingRad: number;
  speedMs: number;
  maxSpeedMs: number;
  accelMs2: number;
  isBraking: boolean;
  route: string[];
  routeIndex: number;
  edgeProgressM: number;
  laneSign: 1 | -1;
  targetParkingId?: string;
  parkedTimerS: number;
  travelTimeS: number;
  waitingTimeS: number;
  idleTimeS: number;
  parkingSearchTimeS: number;
  distanceM: number;
  usedBikeLaneM: number;
  illegalParkFlag: boolean;
  illegalParkingStage: IllegalParkingStage;
  illegalTimerS: number;
  blockedDurationS: number;
  lastRerouteSimTimeS: number;
  reroutingCount: number;
  initialEstimatedTimeS: number;
  initialEstimatedDistM: number;
  additionalDistanceM: number;
  congestionExposureS: number;
  closureTimeLostS: number;
  currentTripStartS: number;
  completedTripDurationsS: number[];
  tripCompletedCount: number;
}
