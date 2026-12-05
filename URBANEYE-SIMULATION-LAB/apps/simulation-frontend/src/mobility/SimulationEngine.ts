import type { UrbanProblem } from "../madina/types";
import {
  DEFAULT_CONFLICT_THRESHOLDS,
  detectSpatialConflicts,
  type ConflictEvent,
} from "./conflicts/ConflictDetection";
import { createInitialSignals, type IntersectionSignal } from "../world/IntersectionSystem";
import {
  STRATEGY_PRESETS,
  type MobilityScenarioConfig,
} from "../world/MobilityInfrastructure";
import { createParkingZones, type ParkingZone } from "../world/ParkingInfrastructure";
import { stepMobilityAgents, type MobilitySimEvent } from "./agents/AgentBehavior";
import { spawnMultimodalAgents } from "./agents/AgentSpawner";
import type { MobilityAgent } from "./agents/AgentTypes";
import {
  computeMobilityKPIs,
  type ComparisonReport,
  type MobilityKPIs,
} from "./analytics/MobilityAnalytics";
import { validateFixedTimestep } from "./physics/VehicleDynamics";
import {
  createRoadNetwork,
  createSeededRng,
  type RoadEdge,
  type RoadNode,
} from "./road-network";
import { buildEdgeCongestionMap } from "./routing/AdaptiveRouting";
import { stepTrafficController } from "./traffic/TrafficController";

export { computeMobilityKPIs, type ComparisonReport, type MobilityKPIs };

export function createMobilityWorld(config: MobilityScenarioConfig): {
  nodes: Record<string, RoadNode>;
  edges: RoadEdge[];
  signals: IntersectionSignal[];
  parkingZones: ParkingZone[];
  agents: MobilityAgent[];
} {
  const { nodes, edges } = createRoadNetwork(
    config.cyclingRoadSpacePercent,
    config.protectedBikeLanes
  );
  const signals = createInitialSignals();
  const parkingZones = createParkingZones(
    config.parkingCapacityLevel,
    config.additionalSpacesPerZone
  );
  const agents = spawnMultimodalAgents({
    seed: config.randomSeed,
    nodes,
    edges,
    parkingZones,
  });

  return { nodes, edges, signals, parkingZones, agents };
}

export function stepSimulationTick(params: {
  nodes: Record<string, RoadNode>;
  edges: RoadEdge[];
  signals: IntersectionSignal[];
  parkingZones: ParkingZone[];
  agents: MobilityAgent[];
  conflicts?: ConflictEvent[];
  config: MobilityScenarioConfig;
  simTimeS: number;
  dt: number;
  conflictEvents: number;
  throughputArrivals: number;
  hazards?: UrbanProblem[];
  hazardsMitigated?: boolean;
}): {
  edges: RoadEdge[];
  signals: IntersectionSignal[];
  parkingZones: ParkingZone[];
  agents: MobilityAgent[];
  conflicts: ConflictEvent[];
  events: MobilitySimEvent[];
  conflictEvents: number;
  throughputArrivals: number;
} {
  const { substeps, subDt } = validateFixedTimestep(params.dt, 0.5);
  if (substeps === 0) {
    return {
      edges: params.edges,
      signals: params.signals,
      parkingZones: params.parkingZones,
      agents: params.agents,
      conflicts: params.conflicts ?? [],
      events: [],
      conflictEvents: params.conflictEvents,
      throughputArrivals: params.throughputArrivals,
    };
  }

  let signals = params.signals;
  let parkingZones = params.parkingZones;
  let agents = params.agents;
  let conflicts = params.conflicts ?? [];
  let conflictEvents = params.conflictEvents;
  let throughputArrivals = params.throughputArrivals;
  const allEvents: MobilitySimEvent[] = [];

  const cMap = buildEdgeCongestionMap(agents, params.edges);
  const edgesWithCongestion = params.edges.map((e) => ({
    ...e,
    congestionLevel: cMap[`${e.from}->${e.to}`] ?? 0,
  }));

  for (let step = 0; step < substeps; step++) {
    const subTime = params.simTimeS - params.dt + (step + 1) * subDt;
    const rng = createSeededRng(
      params.config.randomSeed + Math.round(subTime * 100) * 17
    );

    signals = stepTrafficController(
      signals,
      agents,
      params.config.trafficControlMode,
      subDt
    );

    const stepped = stepMobilityAgents({
      agents,
      nodes: params.nodes,
      edges: edgesWithCongestion,
      signals,
      parkingZones,
      config: params.config,
      simTimeS: subTime,
      dt: subDt,
      rng,
      hazards: params.hazards,
      hazardsMitigated: params.hazardsMitigated,
    });

    agents = stepped.agents;
    parkingZones = stepped.parkingZones;
    throughputArrivals += stepped.arrivalsDelta;
    if (stepped.events.length > 0) {
      allEvents.push(...stepped.events);
    }

    const spatial = detectSpatialConflicts({
      agents,
      existingConflicts: conflicts,
      simTimeS: subTime,
      thresholds: DEFAULT_CONFLICT_THRESHOLDS,
    });
    conflicts = spatial.conflicts;
    conflictEvents += spatial.newEventsCount;
  }

  return {
    edges: edgesWithCongestion,
    signals,
    parkingZones,
    agents,
    conflicts,
    events: allEvents,
    conflictEvents,
    throughputArrivals,
  };
}

/**
 * Deterministic headless comparison between Traditional City and an active/what-if
 * scenario using identical demand, seed, and horizon (120 simulated seconds).
 */
export function runBaselineVsScenarioComparison(
  scenarioConfig: MobilityScenarioConfig,
  customLabel?: string
): ComparisonReport {
  const traditionalConfig: MobilityScenarioConfig = {
    ...scenarioConfig,
    ...STRATEGY_PRESETS.traditional,
    id: "URBANEYE-TRADITIONAL-BASELINE",
    name: "Traditional City",
  };

  const runHeadless = (cfg: MobilityScenarioConfig, ticks = 120): MobilityKPIs => {
    const world = createMobilityWorld(cfg);
    let signals = world.signals;
    let parkingZones = world.parkingZones;
    let agents = world.agents;
    let conflicts: ConflictEvent[] = [];
    let conflictEvents = 0;
    let throughputArrivals = 0;

    for (let t = 1; t <= ticks; t++) {
      const res = stepSimulationTick({
        nodes: world.nodes,
        edges: world.edges,
        signals,
        parkingZones,
        agents,
        conflicts,
        config: cfg,
        simTimeS: t,
        dt: 1,
        conflictEvents,
        throughputArrivals,
      });
      signals = res.signals;
      parkingZones = res.parkingZones;
      agents = res.agents;
      conflicts = res.conflicts;
      conflictEvents = res.conflictEvents;
      throughputArrivals = res.throughputArrivals;
    }

    return computeMobilityKPIs({
      agents,
      signals,
      parkingZones,
      conflicts,
      conflictEvents,
      throughputArrivals,
    });
  };

  const traditional = runHeadless(traditionalConfig, 120);
  const scenario = runHeadless(scenarioConfig, 120);

  const pctDiff = (base: number, cur: number) =>
    base > 0.01 ? Number((((cur - base) / base) * 100).toFixed(1)) : 0;

  return {
    traditional,
    scenario,
    scenarioName: customLabel ?? scenarioConfig.name,
    ticksRun: 120,
    deltas: {
      speedDeltaPct: pctDiff(
        traditional.avgVehicleSpeedKmh,
        scenario.avgVehicleSpeedKmh
      ),
      waitingDeltaPct: pctDiff(
        traditional.avgWaitingTimeS,
        scenario.avgWaitingTimeS
      ),
      illegalParkingDelta:
        scenario.illegalParkingCount - traditional.illegalParkingCount,
      conflictDelta: scenario.conflictEvents - traditional.conflictEvents,
      co2DeltaPct: pctDiff(traditional.estimatedCo2Kg, scenario.estimatedCo2Kg),
    },
    explanation:
      "Comparaison déterministe à demande, géométrie et graine aléatoire identiques (seed=42, 120 s).",
  };
}
