import type { RoutingMode } from "../road-network";

export interface VehicleDynamicsParams {
  maxAccelMs2: number;
  comfortableDecelMs2: number;
  maxBrakingMs2: number;
  lengthM: number;
  desiredGapM: number;
  timeHeadwayS: number;
}

/**
 * Configurable simulation dynamics defaults (not measured local telemetry).
 */
export const VEHICLE_DYNAMICS_DEFAULTS: Record<RoutingMode, VehicleDynamicsParams> = {
  car: {
    maxAccelMs2: 2.0,
    comfortableDecelMs2: 3.5,
    maxBrakingMs2: 7.5,
    lengthM: 4.2,
    desiredGapM: 2.5,
    timeHeadwayS: 1.5,
  },
  motorcycle: {
    maxAccelMs2: 2.5,
    comfortableDecelMs2: 4.0,
    maxBrakingMs2: 8.0,
    lengthM: 2.1,
    desiredGapM: 2.0,
    timeHeadwayS: 1.2,
  },
  bus: {
    maxAccelMs2: 1.0,
    comfortableDecelMs2: 2.5,
    maxBrakingMs2: 5.5,
    lengthM: 8.8,
    desiredGapM: 3.5,
    timeHeadwayS: 2.0,
  },
  delivery: {
    maxAccelMs2: 1.5,
    comfortableDecelMs2: 3.0,
    maxBrakingMs2: 6.5,
    lengthM: 5.8,
    desiredGapM: 3.0,
    timeHeadwayS: 1.8,
  },
  emergency: {
    maxAccelMs2: 2.8,
    comfortableDecelMs2: 4.2,
    maxBrakingMs2: 8.5,
    lengthM: 5.2,
    desiredGapM: 2.5,
    timeHeadwayS: 1.1,
  },
  bicycle: {
    maxAccelMs2: 1.4,
    comfortableDecelMs2: 2.8,
    maxBrakingMs2: 5.0,
    lengthM: 1.8,
    desiredGapM: 1.5,
    timeHeadwayS: 1.2,
  },
  scooter: {
    maxAccelMs2: 1.5,
    comfortableDecelMs2: 3.0,
    maxBrakingMs2: 5.5,
    lengthM: 1.25,
    desiredGapM: 1.5,
    timeHeadwayS: 1.2,
  },
  pedestrian: {
    maxAccelMs2: 1.2,
    comfortableDecelMs2: 2.5,
    maxBrakingMs2: 4.0,
    lengthM: 0.7,
    desiredGapM: 1.0,
    timeHeadwayS: 0.9,
  },
};

export function getDynamicsForMode(
  mode: RoutingMode,
  overrides?: Partial<Record<RoutingMode, Partial<VehicleDynamicsParams>>>
): VehicleDynamicsParams {
  const base = VEHICLE_DYNAMICS_DEFAULTS[mode];
  const patch = overrides?.[mode];
  return patch ? { ...base, ...patch } : base;
}

export function computeSafeStoppingDistance(
  speedMs: number,
  comfortableDecelMs2: number,
  reactionMarginS = 0.4
): number {
  const v = Math.max(0, speedMs);
  const b = Math.max(0.5, comfortableDecelMs2);
  return v * reactionMarginS + (v * v) / (2 * b);
}

export function validateFixedTimestep(dt: number, maxSubstepS = 0.5): {
  substeps: number;
  subDt: number;
} {
  if (!Number.isFinite(dt) || dt <= 0) {
    return { substeps: 0, subDt: 0 };
  }
  const cappedDt = Math.min(dt, 5.0);
  const substeps = Math.max(1, Math.ceil(cappedDt / maxSubstepS));
  return { substeps, subDt: cappedDt / substeps };
}
