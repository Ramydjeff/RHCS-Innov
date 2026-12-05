import type { VehicleDynamicsParams } from "./VehicleDynamics";

export interface IdmInput {
  currentSpeedMs: number;
  targetSpeedMs: number;
  gapM: number | null;
  leadSpeedMs: number;
  params: VehicleDynamicsParams;
  dt: number;
}

/**
 * Simplified Intelligent Driver Model (IDM) longitudinal acceleration & speed update.
 * Produces progressive braking before vehicles or signal stop lines rather than
 * abrupt threshold stops.
 */
export function computeIdmStep(input: IdmInput): {
  nextSpeedMs: number;
  accelMs2: number;
  isBraking: boolean;
} {
  const { currentSpeedMs: v, targetSpeedMs: v0, gapM, leadSpeedMs, params, dt } = input;
  if (dt <= 0) {
    return { nextSpeedMs: Math.max(0, v), accelMs2: 0, isBraking: false };
  }

  const safeV0 = Math.max(0.5, v0);
  const a = params.maxAccelMs2;
  const b = params.comfortableDecelMs2;
  const freeTerm = 1 - Math.pow(Math.max(0, v) / safeV0, 4);

  let interactionTerm = 0;
  if (gapM !== null) {
    const effectiveGap = Math.max(0.05, gapM);
    const deltaV = v - leadSpeedMs;
    const sStar =
      params.desiredGapM +
      Math.max(0, v * params.timeHeadwayS + (v * deltaV) / (2 * Math.sqrt(a * b)));
    interactionTerm = Math.pow(sStar / effectiveGap, 2);
  }

  const rawAccel = a * (freeTerm - interactionTerm);
  const clampedAccel = Math.max(-params.maxBrakingMs2, Math.min(a, rawAccel));
  const nextSpeedMs = Math.max(0, Math.min(safeV0, v + clampedAccel * dt));

  return {
    nextSpeedMs,
    accelMs2: clampedAccel,
    isBraking: clampedAccel < -0.35,
  };
}
