import { estimateAffectedPeopleForProblem, type UncertaintyRange } from "./EstimationEngine";
import type { UrbanProblem } from "./types";

export interface RankedActionItem {
  rank: number;
  problem: UrbanProblem;
  priorityScore: number;
  affectedPeople: UncertaintyRange;
  relocationVector?: {
    from: [number, number, number];
    to: [number, number, number];
  };
  rationale: string;
}

/**
 * Ranks fixes using:
 * priority = (severity * estimated_people_affected * accessibility_weight) / estimated_cost_100k
 * and computes greedy waste-bin relocation vectors away from public building entrances.
 */
export function optimizeUrbanFixes(
  problems: UrbanProblem[],
  districtPopMid: number
): RankedActionItem[] {
  const scored = problems.map((problem) => {
    const affectedPeople = estimateAffectedPeopleForProblem(
      problem,
      districtPopMid
    );
    const costIn100kDzd = Math.max(0.5, problem.estimatedCostDzd / 100000);
    const priorityScore = Number(
      (
        (problem.severity * affectedPeople.mid * problem.accessibilityWeight) /
        costIn100kDzd
      ).toFixed(1)
    );

    const relocationVector = problem.relocateTo
      ? { from: problem.position, to: problem.relocateTo }
      : undefined;

    const rationale = relocationVector
      ? "Éloignement des entrées publiques (Bibliothèque/Daïra) + couverture piétonne optimale."
      : `Ratio impact/coût élevé (${(problem.estimatedCostDzd / 1000).toFixed(0)}k DZD est.).`;

    return {
      problem,
      priorityScore,
      affectedPeople,
      relocationVector,
      rationale,
    };
  });

  scored.sort((a, b) => b.priorityScore - a.priorityScore);
  return scored.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}
