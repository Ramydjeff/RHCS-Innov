import type { MobilityKPIs } from "../mobility/analytics/MobilityAnalytics";
import type { UncertaintyRange } from "./EstimationEngine";
import type { RankedActionItem } from "./OptimizationEngine";
import type { UrbanProblem } from "./types";

export interface ImpactScoreReport {
  realityScore: number;
  optimizedScore: number;
  mobilityTravelTimeS: { reality: UncertaintyRange; optimized: UncertaintyRange };
  environmentCo2Kg: { reality: UncertaintyRange; optimized: UncertaintyRange };
  cleanlinessIndex: { reality: UncertaintyRange; optimized: UncertaintyRange };
  peopleImpacted: UncertaintyRange;
  estimatedCostMdzd: UncertaintyRange;
  label: "estimated";
}

/**
 * Computes Reality vs Optimized Impact Score across Mobility, Environment,
 * People Affected, and Estimated Cost with explicit uncertainty ranges.
 * Formulas are documented in /docs/impact_score.md.
 */
export function computeImpactScore(params: {
  problems: UrbanProblem[];
  rankedPlan: RankedActionItem[];
  kpis: MobilityKPIs;
  appliedRoadClosure: boolean;
}): ImpactScoreReport {
  const { problems, rankedPlan, kpis, appliedRoadClosure } = params;

  const avgSeverity =
    problems.length > 0
      ? problems.reduce((s, p) => s + p.severity, 0) / problems.length
      : 0;

  const baseTravel = Math.max(25, kpis.avgTravelTimeS || 42);
  const closurePenalty = appliedRoadClosure ? 1.18 : 1.0;
  const realityTravelMid = Math.round(baseTravel * 1.24 * closurePenalty);
  const optimizedTravelMid = Math.round(baseTravel * 0.92 * closurePenalty);

  const baseCo2 = Math.max(1.2, kpis.estimatedCo2Kg || 3.4);
  const realityCo2Mid = Number((baseCo2 * 1.18).toFixed(2));
  const optimizedCo2Mid = Number((baseCo2 * 0.88).toFixed(2));

  const realityCleanMid = Math.max(25, Math.round(100 - avgSeverity * 68));
  const optimizedCleanMid = Math.min(96, realityCleanMid + 38);

  const totalCostDzd = problems.reduce((s, p) => s + p.estimatedCostDzd, 0);
  const costMidM = Number((totalCostDzd / 1_000_000).toFixed(2));

  const totalPeopleMid = rankedPlan.reduce(
    (s, r) => s + Math.round(r.affectedPeople.mid * 0.45),
    0
  );

  const realityScore = Math.max(
    18,
    Math.min(72, Math.round(100 - avgSeverity * 52 - (appliedRoadClosure ? 8 : 0)))
  );
  const optimizedScore = Math.min(
    94,
    Math.max(realityScore + 18, Math.round(realityScore + 34 - (appliedRoadClosure ? 4 : 0)))
  );

  return {
    realityScore,
    optimizedScore,
    mobilityTravelTimeS: {
      reality: {
        min: Math.round(realityTravelMid * 0.88),
        mid: realityTravelMid,
        max: Math.round(realityTravelMid * 1.14),
        unit: "s",
        confidence: "moderate",
        label: "estimated",
      },
      optimized: {
        min: Math.round(optimizedTravelMid * 0.88),
        mid: optimizedTravelMid,
        max: Math.round(optimizedTravelMid * 1.12),
        unit: "s",
        confidence: "moderate",
        label: "estimated",
      },
    },
    environmentCo2Kg: {
      reality: {
        min: Number((realityCo2Mid * 0.85).toFixed(2)),
        mid: realityCo2Mid,
        max: Number((realityCo2Mid * 1.18).toFixed(2)),
        unit: "kg",
        confidence: "moderate",
        label: "estimated",
      },
      optimized: {
        min: Number((optimizedCo2Mid * 0.85).toFixed(2)),
        mid: optimizedCo2Mid,
        max: Number((optimizedCo2Mid * 1.15).toFixed(2)),
        unit: "kg",
        confidence: "moderate",
        label: "estimated",
      },
    },
    cleanlinessIndex: {
      reality: {
        min: Math.max(15, realityCleanMid - 8),
        mid: realityCleanMid,
        max: realityCleanMid + 8,
        unit: "/100",
        confidence: "moderate",
        label: "estimated",
      },
      optimized: {
        min: optimizedCleanMid - 6,
        mid: optimizedCleanMid,
        max: Math.min(99, optimizedCleanMid + 4),
        unit: "/100",
        confidence: "moderate",
        label: "estimated",
      },
    },
    peopleImpacted: {
      min: Math.round(totalPeopleMid * 0.78),
      mid: totalPeopleMid,
      max: Math.round(totalPeopleMid * 1.28),
      unit: "citoyens/j",
      confidence: "moderate",
      label: "estimated",
    },
    estimatedCostMdzd: {
      min: Number((costMidM * 0.85).toFixed(2)),
      mid: costMidM,
      max: Number((costMidM * 1.25).toFixed(2)),
      unit: "M DZD",
      confidence: "low",
      label: "estimated",
    },
    label: "estimated",
  };
}
