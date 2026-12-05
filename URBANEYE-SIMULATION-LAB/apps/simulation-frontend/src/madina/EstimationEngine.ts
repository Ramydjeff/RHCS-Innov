import type { Asset } from "../entities/Asset";
import type { MobilityAgent } from "../mobility/agents/AgentTypes";
import type { UrbanProblem } from "./types";

export interface UncertaintyRange {
  min: number;
  mid: number;
  max: number;
  unit: string;
  confidence: "low" | "moderate" | "high";
  label: "estimated" | "simulated";
}

export interface DistrictEstimation {
  population: UncertaintyRange;
  vehiclesPerHour: UncertaintyRange;
  visitorsPerDay: UncertaintyRange;
  heightCorrectionNote: string;
}

/**
 * Estimates Bab Ezzouar district population from building footprints * floor height
 * (correcting satellite-only underestimation on multi-story blocks) + field calibration factor.
 */
export function estimateDistrictPopulation(
  assets: Asset[],
  agents: MobilityAgent[]
): DistrictEstimation {
  const buildings = assets.filter((a) => a.asset_type === "building");
  let totalFloorAreaM2 = 0;

  for (const b of buildings) {
    const [w, h, d] = b.dimensions;
    const estFloors = Math.max(1, Math.round(h / 3.4));
    totalFloorAreaM2 += w * d * estFloors;
  }

  // Calibration assumption: ~28 m2 gross floor area per occupant/worker (range 22..36 m2)
  const popMid = Math.round(totalFloorAreaM2 / 28);
  const popMin = Math.round(totalFloorAreaM2 / 36);
  const popMax = Math.round(totalFloorAreaM2 / 22);

  const activeVehicles = agents.filter(
    (a) => a.type !== "pedestrian" && a.state !== "PARKING" && a.state !== "ARRIVED"
  ).length;
  const flowMid = Math.max(180, activeVehicles * 14);

  return {
    population: {
      min: popMin,
      mid: popMid,
      max: popMax,
      unit: "hab.",
      confidence: "moderate",
      label: "estimated",
    },
    vehiclesPerHour: {
      min: Math.round(flowMid * 0.8),
      mid: flowMid,
      max: Math.round(flowMid * 1.25),
      unit: "véh/h",
      confidence: "moderate",
      label: "estimated",
    },
    visitorsPerDay: {
      min: Math.round(popMid * 0.35),
      mid: Math.round(popMid * 0.48),
      max: Math.round(popMid * 0.65),
      unit: "visiteurs/j",
      confidence: "low",
      label: "simulated",
    },
    heightCorrectionNote:
      "Calculé sur empreinte × étages 3D (corrige la sous-estimation satellite des tours).",
  };
}

export function estimateAffectedPeopleForProblem(
  problem: UrbanProblem,
  districtPopMid: number
): UncertaintyRange {
  const baseShare =
    problem.type === "missing_school_crosswalk"
      ? 0.26
      : problem.type === "missing_green_buffer" ||
          problem.type === "pothole" ||
          problem.type === "chaotic_speedbumps"
        ? 0.24
        : problem.type === "badly_placed_bin" || problem.type === "broken_sidewalk"
          ? 0.19
          : 0.14;
  const mid = Math.max(45, Math.round(districtPopMid * baseShare * problem.severity));
  return {
    min: Math.round(mid * 0.75),
    mid,
    max: Math.round(mid * 1.3),
    unit: "pers./j",
    confidence: "moderate",
    label: "estimated",
  };
}
