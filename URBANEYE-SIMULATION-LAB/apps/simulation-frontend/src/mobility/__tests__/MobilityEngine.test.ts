import { describe, expect, it } from "vitest";
import { forecastUrbanConditions } from "../../intelligence/PredictionEngine";
import { generateUrbanRecommendations } from "../../intelligence/DecisionEngine";
import { createInitialSignals } from "../../world/IntersectionSystem";
import { DEFAULT_BALANCED_SCENARIO } from "../../world/MobilityInfrastructure";
import { createParkingZones } from "../../world/ParkingInfrastructure";
import { stepMobilityAgents } from "../agents/AgentBehavior";
import type { MobilityAgent } from "../agents/AgentTypes";
import { detectSpatialConflicts } from "../conflicts/ConflictDetection";
import { ParkingManager } from "../parking/ParkingManager";
import { computeIdmStep } from "../physics/CarFollowing";
import { getDynamicsForMode } from "../physics/VehicleDynamics";
import {
  computeActualCyclingSurfacePercent,
  createRoadNetwork,
  createSeededRng,
  setRoadClosureConsistent,
  type RoadEdge,
  type RoadNode,
} from "../road-network";
import { findAdaptivePath } from "../routing/AdaptiveRouting";
import {
  computeMobilityKPIs,
  runBaselineVsScenarioComparison,
  stepSimulationTick,
} from "../SimulationEngine";

function makeTestAgent(overrides: Partial<MobilityAgent> = {}): MobilityAgent {
  return {
    id: "CAR-TEST-1",
    type: "car",
    state: "TRAVELLING",
    tripPhase: "ROUTE_TRAVELLING",
    position: [0, 0.2, 0],
    headingRad: 0,
    speedMs: 10,
    maxSpeedMs: 12,
    accelMs2: 0,
    isBraking: false,
    route: ["N-0-0", "N-1-0", "N-2-0"],
    routeIndex: 0,
    edgeProgressM: 0,
    laneSign: 1,
    parkedTimerS: 0,
    travelTimeS: 0,
    waitingTimeS: 0,
    idleTimeS: 0,
    parkingSearchTimeS: 0,
    distanceM: 0,
    usedBikeLaneM: 0,
    illegalParkFlag: false,
    illegalParkingStage: "NONE",
    illegalTimerS: 0,
    blockedDurationS: 0,
    lastRerouteSimTimeS: -999,
    reroutingCount: 0,
    initialEstimatedTimeS: 20,
    initialEstimatedDistM: 175,
    additionalDistanceM: 0,
    congestionExposureS: 0,
    closureTimeLostS: 0,
    currentTripStartS: 0,
    completedTripDurationsS: [],
    tripCompletedCount: 0,
    ...overrides,
  };
}

function makeSimpleLineNetwork(): {
  nodes: Record<string, RoadNode>;
  edges: RoadEdge[];
} {
  const nodes: Record<string, RoadNode> = {
    A: { id: "A", x: 0, z: 0, gridX: 0, gridZ: 0 },
    B: { id: "B", x: 20, z: 0, gridX: 1, gridZ: 0 },
    C: { id: "C", x: 40, z: 0, gridX: 2, gridZ: 0 },
  };
  const baseEdgeProps = {
    roadWidthM: 12,
    lanes: 2,
    capacityVehicles: 12,
    congestionLevel: 0,
    isOneWay: false,
    hasBusLane: false,
    bikeLaneWidthM: 0,
    bikeLaneCapacity: 0,
    allowedModes: ["car", "motorcycle", "bicycle", "scooter", "bus", "pedestrian", "delivery", "emergency"] as RoadEdge["allowedModes"],
  };
  const edges: RoadEdge[] = [
    {
      ...baseEdgeProps,
      id: "A->B",
      roadId: "R1",
      from: "A",
      to: "B",
      lengthM: 20,
      speedLimitMs: 13.8,
      roadType: "main",
      hasProtectedBikeLane: false,
      isClosed: false,
      dirX: 1,
      dirZ: 0,
      rightX: 0,
      rightZ: 1,
    },
    {
      ...baseEdgeProps,
      id: "B->C",
      roadId: "R1",
      from: "B",
      to: "C",
      lengthM: 20,
      speedLimitMs: 13.8,
      roadType: "main",
      hasProtectedBikeLane: false,
      isClosed: false,
      dirX: 1,
      dirZ: 0,
      rightX: 0,
      rightZ: 1,
    },
  ];
  return { nodes, edges };
}

describe("UrbanEye Mobility Engine — Core Requirements", () => {
  it("1. Preserves residual movement distance across edge transitions", () => {
    const { nodes, edges } = makeSimpleLineNetwork();
    const agent = makeTestAgent({
      route: ["A", "B", "C"],
      edgeProgressM: 16,
      speedMs: 10,
      maxSpeedMs: 10,
    });

    const res = stepMobilityAgents({
      agents: [agent],
      nodes,
      edges,
      signals: [],
      parkingZones: [],
      config: DEFAULT_BALANCED_SCENARIO,
      simTimeS: 1,
      dt: 1,
      rng: createSeededRng(42),
    });

    const updated = res.agents[0];
    expect(updated.routeIndex).toBe(1);
    expect(updated.edgeProgressM).toBeGreaterThan(3);
    expect(updated.edgeProgressM).toBeCloseTo(updated.distanceM - 4, 4);
    expect(updated.position[0]).toBeCloseTo(20 + updated.edgeProgressM, 4);
  });

  it("2. Vehicle stops before a red light stop line", () => {
    const { nodes, edges } = createRoadNetwork(5, true);
    const signals = createInitialSignals();
    // Force SIG-01 at N-2-2 (0,0) to EW_GREEN -> NS approach (N-2-1 -> N-2-2) is RED
    const sig01 = signals.find((s) => s.nodeId === "N-2-2")!;
    sig01.phase = "EW_GREEN";

    let agent = makeTestAgent({
      route: ["N-2-1", "N-2-2", "N-2-3"],
      edgeProgressM: 66, // 85m edge, stop line at 76.5m
      speedMs: 9,
      maxSpeedMs: 12,
    });

    for (let t = 1; t <= 12; t++) {
      const res = stepMobilityAgents({
        agents: [agent],
        nodes,
        edges,
        signals: [sig01],
        parkingZones: [],
        config: DEFAULT_BALANCED_SCENARIO,
        simTimeS: t,
        dt: 0.5,
        rng: createSeededRng(42),
      });
      agent = res.agents[0];
    }

    expect(agent.routeIndex).toBe(0);
    expect(agent.edgeProgressM).toBeLessThanOrEqual(77.5);
    expect(agent.speedMs).toBeLessThan(0.5);
  });

  it("3. Vehicle resumes movement after signal turns green", () => {
    const { nodes, edges } = createRoadNetwork(5, true);
    const sig01 = createInitialSignals().find((s) => s.nodeId === "N-2-2")!;
    sig01.phase = "NS_GREEN";

    let agent = makeTestAgent({
      state: "WAITING",
      route: ["N-2-1", "N-2-2", "N-2-3"],
      edgeProgressM: 76,
      speedMs: 0,
      maxSpeedMs: 12,
    });

    for (let t = 1; t <= 6; t++) {
      const res = stepMobilityAgents({
        agents: [agent],
        nodes,
        edges,
        signals: [sig01],
        parkingZones: [],
        config: DEFAULT_BALANCED_SCENARIO,
        simTimeS: t,
        dt: 0.5,
        rng: createSeededRng(42),
      });
      agent = res.agents[0];
    }

    expect(agent.speedMs).toBeGreaterThan(2);
    expect(agent.state).toBe("TRAVELLING");
  });

  it("4 & 5. Vehicle does not pass through a closed road and reroutes when alternative exists", () => {
    const { nodes, edges } = createRoadNetwork(5, true);
    const closedEdges = edges.map((e) =>
      e.roadId === "ROAD-004" ? { ...e, isClosed: true } : e
    );

    const agent = makeTestAgent({
      route: ["N-3-3", "N-3-2", "N-3-1"],
      edgeProgressM: 0,
    });

    const res = stepMobilityAgents({
      agents: [agent],
      nodes,
      edges: closedEdges,
      signals: [],
      parkingZones: [],
      config: DEFAULT_BALANCED_SCENARIO,
      simTimeS: 10,
      dt: 1,
      rng: createSeededRng(42),
    });

    const updated = res.agents[0];
    expect(updated.reroutingCount).toBeGreaterThanOrEqual(1);
    const usesClosed = updated.route.some((nodeId, idx) => {
      if (idx >= updated.route.length - 1) return false;
      const e = closedEdges.find(
        (ed) => ed.from === nodeId && ed.to === updated.route[idx + 1]
      );
      return e?.isClosed;
    });
    expect(usesClosed).toBe(false);
  });

  it("6 & 7. Vehicle enters BLOCKED when no path exists and recovers when route opens", () => {
    const { nodes, edges } = makeSimpleLineNetwork();
    const closedAll = edges.map((e) => ({ ...e, isClosed: true }));

    const agent = makeTestAgent({
      route: ["A", "B", "C"],
      edgeProgressM: 0,
    });

    const blockedStep = stepMobilityAgents({
      agents: [agent],
      nodes,
      edges: closedAll,
      signals: [],
      parkingZones: [],
      config: DEFAULT_BALANCED_SCENARIO,
      simTimeS: 1,
      dt: 1,
      rng: createSeededRng(42),
    });

    expect(blockedStep.agents[0].state).toBe("BLOCKED");
    expect(blockedStep.agents[0].blockedDurationS).toBe(1);

    // Reopen network -> vehicle recovers cleanly
    const recoveredStep = stepMobilityAgents({
      agents: blockedStep.agents,
      nodes,
      edges,
      signals: [],
      parkingZones: [],
      config: DEFAULT_BALANCED_SCENARIO,
      simTimeS: 2,
      dt: 1,
      rng: createSeededRng(42),
    });

    expect(recoveredStep.agents[0].state).toBe("TRAVELLING");
  });

  it("8. Two vehicles maintain a safe following distance via IDM", () => {
    const dyn = getDynamicsForMode("car");
    const stepClose = computeIdmStep({
      currentSpeedMs: 11,
      targetSpeedMs: 12,
      gapM: 3.0,
      leadSpeedMs: 0,
      params: dyn,
      dt: 0.5,
    });
    expect(stepClose.isBraking).toBe(true);
    expect(stepClose.nextSpeedMs).toBeLessThan(11);
  });

  it("9 & 10. Spatial conflict detection detects crossing risk and deduplicates persistent conflicts", () => {
    const carA = makeTestAgent({
      id: "CAR-A",
      type: "car",
      position: [-4, 0.2, 0],
      headingRad: Math.PI / 2, // Moving +X
      speedMs: 10,
    });
    const pedB = makeTestAgent({
      id: "PED-B",
      type: "pedestrian",
      position: [0, 0.2, -2],
      headingRad: 0, // Moving +Z across car path
      speedMs: 1.5,
    });

    const firstTick = detectSpatialConflicts({
      agents: [carA, pedB],
      existingConflicts: [],
      simTimeS: 1,
    });

    expect(firstTick.conflicts.length).toBe(1);
    expect(firstTick.conflicts[0].lifecycle).toBe("DETECTED");
    expect(firstTick.newEventsCount).toBe(1);

    // Next tick with same pair approaching -> transitions to MONITORING without duplicating
    const secondTick = detectSpatialConflicts({
      agents: [
        { ...carA, position: [-2.5, 0.2, 0] },
        { ...pedB, position: [0, 0.2, -1.5] },
      ],
      existingConflicts: firstTick.conflicts,
      simTimeS: 2,
    });

    expect(secondTick.conflicts.length).toBe(1);
    expect(secondTick.conflicts[0].lifecycle).toBe("MONITORING");
    expect(secondTick.newEventsCount).toBe(0);
  });

  it("11 & 12. Parking capacity is never exceeded and availability matches occupancy", () => {
    const zones = createParkingZones(0, 2);
    const target = zones.find((z) => z.parking_id === "PARK-DLV-001")!;
    const initialCap = target.capacity;

    for (let i = 0; i < initialCap + 5; i++) {
      ParkingManager.allocateSpace(zones, "PARK-DLV-001", "delivery");
    }

    expect(target.occupied).toBeLessThanOrEqual(target.capacity);
    expect(target.available).toBe(Math.max(0, target.capacity - target.occupied));
  });

  it("13 & 14. Illegal parking clears via lifecycle and trip completion counts once", () => {
    const { nodes, edges } = makeSimpleLineNetwork();
    const zones = createParkingZones(0, 2).map((z) => ({
      ...z,
      occupied: z.capacity,
      available: 0,
    }));

    // Agent arrives at destination with all car parks full -> enters ILLEGAL_PARKING
    let agent = makeTestAgent({
      route: ["A"],
      routeIndex: 0,
      targetParkingId: "PARK-CAR-001",
    });

    let res = stepMobilityAgents({
      agents: [agent],
      nodes,
      edges,
      signals: [],
      parkingZones: zones,
      config: DEFAULT_BALANCED_SCENARIO,
      simTimeS: 1,
      dt: 1,
      rng: createSeededRng(42),
    });
    agent = res.agents[0];
    expect(agent.illegalParkFlag).toBe(true);
    expect(agent.illegalParkingStage).toBe("DETECTED");
    expect(res.arrivalsDelta).toBe(0);

    // Advance >= 15s -> intervention clears illegal parking and completes trip exactly once
    for (let t = 2; t <= 16; t++) {
      res = stepMobilityAgents({
        agents: [agent],
        nodes,
        edges,
        signals: [],
        parkingZones: res.parkingZones,
        config: DEFAULT_BALANCED_SCENARIO,
        simTimeS: t,
        dt: 1,
        rng: createSeededRng(42),
      });
      agent = res.agents[0];
    }

    expect(agent.illegalParkFlag).toBe(false);
    expect(agent.tripCompletedCount).toBe(1);
  });

  it("15. Baseline vs scenario comparison is strictly deterministic", () => {
    const r1 = runBaselineVsScenarioComparison(DEFAULT_BALANCED_SCENARIO);
    const r2 = runBaselineVsScenarioComparison(DEFAULT_BALANCED_SCENARIO);
    expect(r1).toEqual(r2);
  });

  it("16. Fixed timestep substepping keeps simulation independent of large dt accumulation", () => {
    const { nodes, edges } = createRoadNetwork(5, true);
    const signals = createInitialSignals();
    const zones = createParkingZones(2, 2);
    const agent = makeTestAgent({
      route: ["N-0-2", "N-1-2", "N-2-2"],
      edgeProgressM: 0,
      speedMs: 10,
      maxSpeedMs: 10,
    });

    // Compare 2 steps of dt=0.5 vs 1 step of dt=1.0
    let aSplit = [agent];
    let sigSplit = signals;
    for (let i = 1; i <= 2; i++) {
      const r = stepSimulationTick({
        nodes,
        edges,
        signals: sigSplit,
        parkingZones: zones,
        agents: aSplit,
        config: DEFAULT_BALANCED_SCENARIO,
        simTimeS: i * 0.5,
        dt: 0.5,
        conflictEvents: 0,
        throughputArrivals: 0,
      });
      aSplit = r.agents;
      sigSplit = r.signals;
    }

    const rWhole = stepSimulationTick({
      nodes,
      edges,
      signals,
      parkingZones: zones,
      agents: [agent],
      config: DEFAULT_BALANCED_SCENARIO,
      simTimeS: 1,
      dt: 1,
      conflictEvents: 0,
      throughputArrivals: 0,
    });

    expect(aSplit[0].distanceM).toBeCloseTo(rWhole.agents[0].distanceM, 2);
  });
});

describe("UrbanEye Mobility Engine — Edge Cases & Intelligence", () => {
  it("Handles empty networks, missing route nodes, zero-length edges, missing signals, zero-capacity parking, invalid dt", () => {
    // Empty network & missing nodes
    expect(
      findAdaptivePath({
        nodes: {},
        edges: [],
        startId: "MISSING-A",
        goalId: "MISSING-B",
        mode: "car",
      })
    ).toEqual([]);

    // Zero-length edge safely ignored
    const zeroEdges: RoadEdge[] = [
      {
        id: "Z1",
        roadId: "RZ",
        from: "A",
        to: "B",
        lengthM: 0,
        roadWidthM: 12,
        lanes: 2,
        capacityVehicles: 10,
        congestionLevel: 0,
        speedLimitMs: 10,
        roadType: "main",
        isOneWay: false,
        hasBusLane: false,
        hasProtectedBikeLane: false,
        bikeLaneWidthM: 0,
        bikeLaneCapacity: 0,
        allowedModes: ["car"],
        isClosed: false,
        dirX: 1,
        dirZ: 0,
        rightX: 0,
        rightZ: 1,
      },
    ];
    expect(
      findAdaptivePath({
        nodes: {
          A: { id: "A", x: 0, z: 0, gridX: 0, gridZ: 0 },
          B: { id: "B", x: 0, z: 0, gridX: 0, gridZ: 0 },
        },
        edges: zeroEdges,
        startId: "A",
        goalId: "B",
        mode: "car",
      })
    ).toEqual([]);

    // Zero-capacity parking zone stays consistent
    const zeroZone = ParkingManager.syncConsistency({
      ...createParkingZones(0, 0)[0],
      capacity: 0,
      occupied: 3,
    });
    expect(zeroZone.available).toBe(0);
    expect(zeroZone.occupied).toBe(0);

    // Invalid timesteps (0 or NaN) produce safe no-op
    const invalidStep = stepSimulationTick({
      nodes: {},
      edges: [],
      signals: [],
      parkingZones: [zeroZone],
      agents: [],
      config: DEFAULT_BALANCED_SCENARIO,
      simTimeS: 0,
      dt: Number.NaN,
      conflictEvents: 0,
      throughputArrivals: 0,
    });
    expect(invalidStep.events).toEqual([]);

    // Intelligence prediction & recommendation generation
    const kpis = computeMobilityKPIs({
      agents: [],
      signals: [],
      parkingZones: [zeroZone],
      conflictEvents: 0,
      throughputArrivals: 0,
    });
    const preds = forecastUrbanConditions(
      [
        { simTimeS: 10, congestionIndex: 1.1, avgQueueLength: 1, parkingOccupancyPct: 70, conflictEvents: 1 },
        { simTimeS: 20, congestionIndex: 1.25, avgQueueLength: 2, parkingOccupancyPct: 80, conflictEvents: 2 },
        { simTimeS: 30, congestionIndex: 1.4, avgQueueLength: 3, parkingOccupancyPct: 90, conflictEvents: 3 },
      ],
      kpis
    );
    expect(preds[0].trend).toBe("rising");
    const recs = generateUrbanRecommendations({
      agents: [],
      signals: [],
      parkingZones: [zeroZone],
      edges: [],
      conflicts: [],
      predictions: preds,
      config: DEFAULT_BALANCED_SCENARIO,
      existingStatuses: {},
    });
    expect(recs.length).toBeGreaterThan(0);
  });

  it("Enforces one-way corridors, bidirectional road closure consistency, and mathematical bike area allocation", () => {
    const net0 = createRoadNetwork(0, false);
    expect(computeActualCyclingSurfacePercent(net0.edges)).toBe(0);

    const net5 = createRoadNetwork(5, true);
    const pct5 = computeActualCyclingSurfacePercent(net5.edges);
    expect(pct5).toBeGreaterThan(3);
    expect(pct5).toBeLessThan(8);

    // ROAD-003 is one-way southbound (N-1-1 -> N-1-2 exists, reverse does not)
    expect(
      net5.edges.some((e) => e.roadId === "ROAD-003" && e.from === "N-1-1" && e.to === "N-1-2")
    ).toBe(true);
    expect(
      net5.edges.some((e) => e.roadId === "ROAD-003" && e.from === "N-1-2" && e.to === "N-1-1")
    ).toBe(false);

    // Bidirectional closure consistency on ROAD-001
    const closedNet = setRoadClosureConsistent(net5.edges, "ROAD-001", true);
    const road001Edges = closedNet.filter((e) => e.roadId === "ROAD-001");
    expect(road001Edges.length).toBeGreaterThan(0);
    expect(road001Edges.every((e) => e.isClosed)).toBe(true);
  });
});
