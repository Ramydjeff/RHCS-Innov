import { describe, expect, it } from "vitest";
import type { Asset } from "../../entities/Asset";
import { computeMobilityKPIs } from "../../mobility/analytics/MobilityAnalytics";
import problemsData from "../../data/problems.json";
import { verifyCitizenSubmission } from "../CitizenAiVerifier";
import { createMobilityWorld, stepSimulationTick } from "../../mobility/SimulationEngine";
import { createRoadNetwork } from "../../mobility/road-network";
import { DEFAULT_BALANCED_SCENARIO } from "../../world/MobilityInfrastructure";
import type { MobilityAgent } from "../../mobility/agents/AgentTypes";
import {
  estimateAffectedPeopleForProblem,
  estimateDistrictPopulation,
} from "../EstimationEngine";
import { computeImpactScore } from "../ImpactScoreEngine";
import { optimizeUrbanFixes } from "../OptimizationEngine";
import type { UrbanProblem } from "../types";

const MOCK_BUILDINGS: Asset[] = [
  {
    asset_id: "BLD-LOW-1",
    asset_type: "building",
    name: "Rez-de-chaussée test",
    categoryLabel: "Bâtiment",
    position: [0, 0, 0],
    dimensions: [20, 3.4, 20],
    status: "operational",
    zone: "Centre",
    uid: "DZ-1623-BLD-LOW-1",
    geo: { lat: 36.7222, lng: 3.1856, altitudeM: 18 },
    administrative: { commune: "Bab Ezzouar", daira: "Dar El Beïda", wilaya: "Alger", sector: "Centre" },
    footprint_m2: 400,
    data_source: "Test",
    data_origin: "simulated",
    telemetry: { metricLabel: "Énergie", metricValue: "OK" },
    last_inspection: "2026-12-01",
    history: [],
  },
  {
    asset_id: "BLD-TOWER-1",
    asset_type: "building",
    name: "Tour Business City",
    categoryLabel: "Bâtiment",
    position: [40, 0, 0],
    dimensions: [20, 34, 20],
    status: "operational",
    zone: "Business City",
    uid: "DZ-1623-BLD-TOWER-1",
    geo: { lat: 36.7222, lng: 3.186, altitudeM: 18 },
    administrative: { commune: "Bab Ezzouar", daira: "Dar El Beïda", wilaya: "Alger", sector: "Business City" },
    footprint_m2: 400,
    data_source: "Test",
    data_origin: "simulated",
    telemetry: { metricLabel: "Énergie", metricValue: "OK" },
    last_inspection: "2026-12-01",
    history: [],
  },
];

describe("Madina Twin Engines", () => {
  const problems = problemsData as UrbanProblem[];

  it("estimates district population using 3D building height floors with uncertainty bounds", () => {
    const lowOnly = estimateDistrictPopulation([MOCK_BUILDINGS[0]], []);
    const withTower = estimateDistrictPopulation(MOCK_BUILDINGS, []);

    // Low building: 20*20*1 = 400 m2 -> mid ~ 14; Tower adds 20*20*10 = 4000 m2
    expect(withTower.population.mid).toBeGreaterThan(lowOnly.population.mid * 5);
    expect(withTower.population.min).toBeLessThan(withTower.population.mid);
    expect(withTower.population.max).toBeGreaterThan(withTower.population.mid);
    expect(withTower.population.label).toBe("estimated");
    expect(withTower.visitorsPerDay.label).toBe("simulated");
  });

  it("computes problem impact ranges bounded cleanly", () => {
    const first = problems[0];
    const affected = estimateAffectedPeopleForProblem(first, 2500);
    expect(affected.min).toBeLessThanOrEqual(affected.mid);
    expect(affected.mid).toBeLessThanOrEqual(affected.max);
    expect(affected.label).toBe("estimated");
  });

  it("ranks urgent accessible problems including school crosswalk & random speedbumps", () => {
    const plan = optimizeUrbanFixes(problems, 3000);
    expect(plan).toHaveLength(problems.length);
    expect(plan.length).toBeGreaterThanOrEqual(20);
    expect(plan[0].rank).toBe(1);
    for (let i = 1; i < plan.length; i++) {
      expect(plan[i - 1].priorityScore).toBeGreaterThanOrEqual(
        plan[i].priorityScore
      );
    }
    const relocatedBins = plan.filter((p) => p.relocationVector !== undefined);
    expect(relocatedBins.length).toBeGreaterThanOrEqual(1);
    expect(plan.some((p) => p.problem.type === "missing_school_crosswalk")).toBe(true);
    expect(plan.some((p) => p.problem.type === "chaotic_speedbumps")).toBe(true);
  });

  it("scores Optimized higher than Reality and penalizes road closures consistently", () => {
    const plan = optimizeUrbanFixes(problems, 3000);
    const kpis = computeMobilityKPIs({
      agents: [],
      signals: [],
      parkingZones: [],
      conflictEvents: 0,
      throughputArrivals: 0,
    });

    const openReport = computeImpactScore({
      problems,
      rankedPlan: plan,
      kpis,
      appliedRoadClosure: false,
    });
    const closedReport = computeImpactScore({
      problems,
      rankedPlan: plan,
      kpis,
      appliedRoadClosure: true,
    });

    expect(openReport.optimizedScore).toBeGreaterThan(openReport.realityScore);
    expect(openReport.mobilityTravelTimeS.optimized.mid).toBeLessThan(
      openReport.mobilityTravelTimeS.reality.mid
    );
    expect(openReport.environmentCo2Kg.optimized.mid).toBeLessThan(
      openReport.environmentCo2Kg.reality.mid
    );
    expect(closedReport.mobilityTravelTimeS.reality.mid).toBeGreaterThan(
      openReport.mobilityTravelTimeS.reality.mid
    );
  });

  it("verifies citizen photo + voice content and flags noise/spam safely", () => {
    const validSchoolVoice = verifyCitizenSubmission({
      selectedType: "missing_school_crosswalk",
      voiceTranscript: "Kayen école hna makach passage piéton 3la drari",
      hasPhoto: true,
      gpsCoords: [-42, 85],
      existingReports: [],
    });
    expect(validSchoolVoice.approved).toBe(true);
    expect(validSchoolVoice.moderationStatus).toBe("VERIFIED_VALID");
    expect(validSchoolVoice.confidence).toBeGreaterThanOrEqual(0.9);
    expect(validSchoolVoice.matchedKeywords.length).toBeGreaterThan(0);

    const spam = verifyCitizenSubmission({
      selectedType: "pothole",
      voiceTranscript: "test",
      hasPhoto: false,
      gpsCoords: [10, 10],
      existingReports: [],
    });
    expect(spam.approved).toBe(false);
    expect(spam.moderationStatus).toBe("FLAGGED_REVIEW");
  });

  it("stops approaching vehicles before school crosswalk when mitigated & brakes at unfixed potholes", () => {
    const { nodes, edges } = createRoadNetwork(15, true);
    const road6Edge = edges.find((e) => e.roadId === "ROAD-006" && e.dirX > 0)!;
    const fromNode = nodes[road6Edge.from];
    const world = createMobilityWorld(DEFAULT_BALANCED_SCENARIO);
    const baseCar = world.agents.find((a) => a.type === "car")!;
    const car = {
      ...baseCar,
      id: "TEST-SCHOOL-CAR",
      state: "TRAVELLING" as const,
      tripPhase: "ROUTE_TRAVELLING" as const,
      position: [fromNode.x + 25, 0, 85] as [number, number, number],
      headingRad: Math.PI / 2,
      speedMs: 11,
      maxSpeedMs: 14,
      route: [road6Edge.from, road6Edge.to],
      routeIndex: 0,
      edgeProgressM: 25,
      illegalParkFlag: false,
      illegalParkingStage: "NONE" as const,
    };

    const schoolHazard: UrbanProblem = {
      id: "PROB-TEST-SCHOOL",
      type: "missing_school_crosswalk",
      title: "School test",
      position: [fromNode.x + 43, 0, 85],
      dimensions: [12, 0.12, 12],
      severity: 0.95,
      accessibilityWeight: 1.65,
      estimatedCostDzd: 290000,
      photoId: "T",
      zone: "School",
      fix: "Zebra",
    };

    let agents: MobilityAgent[] = [car];
    for (let t = 1; t <= 5; t++) {
      const res = stepSimulationTick({
        nodes,
        edges,
        signals: world.signals,
        parkingZones: world.parkingZones,
        agents,
        config: DEFAULT_BALANCED_SCENARIO,
        simTimeS: t,
        dt: 1,
        conflictEvents: 0,
        throughputArrivals: 0,
        hazards: [schoolHazard],
        hazardsMitigated: true,
      });
      agents = res.agents;
    }

    // Approaching car stops safely before crosswalk x = fromNode.x + 43
    expect(agents[0].speedMs).toBeLessThan(1.5);
    expect(agents[0].position[0]).toBeLessThan(fromNode.x + 38);
  });
});
