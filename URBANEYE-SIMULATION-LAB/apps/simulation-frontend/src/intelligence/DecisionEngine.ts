import type { ConflictEvent } from "../mobility/conflicts/ConflictDetection";
import type { MobilityAgent } from "../mobility/agents/AgentTypes";
import type { RoadEdge } from "../mobility/road-network";
import type { IntersectionSignal, TrafficControlMode } from "../world/IntersectionSystem";
import type { MobilityScenarioConfig } from "../world/MobilityInfrastructure";
import type { ParkingZone } from "../world/ParkingInfrastructure";
import type { UrbanPrediction } from "./PredictionEngine";

export type RecommendationStatus = "pending" | "accepted" | "rejected";

export type RecommendationAction =
  | { kind: "switch_traffic_control"; mode: TrafficControlMode }
  | { kind: "expand_parking"; parkingId: string; extraSpaces: number }
  | { kind: "add_bike_lane"; roadId: string }
  | { kind: "reopen_road"; roadId: string };

export interface UrbanRecommendation {
  id: string;
  targetAsset: string;
  problemDetected: string;
  proposedIntervention: string;
  action: RecommendationAction;
  expectedImpact: string;
  priority: "P1" | "P2" | "P3";
  confidence: "low" | "moderate" | "high";
  explanation: string;
  status: RecommendationStatus;
}

export function generateUrbanRecommendations(params: {
  agents: MobilityAgent[];
  signals: IntersectionSignal[];
  parkingZones: ParkingZone[];
  edges: RoadEdge[];
  conflicts: ConflictEvent[];
  predictions: UrbanPrediction[];
  config: MobilityScenarioConfig;
  existingStatuses: Record<string, RecommendationStatus>;
}): UrbanRecommendation[] {
  const {
    agents,
    signals,
    parkingZones,
    edges,
    conflicts,
    config,
    existingStatuses,
  } = params;

  const recs: UrbanRecommendation[] = [];

  // 1. Saturated parking zone recommendation
  const saturatedZone = parkingZones.find(
    (p) => p.status === "critical" || p.illegalCount > 0 || p.available === 0
  );
  if (saturatedZone) {
    const id = `REC-PARK-${saturatedZone.parking_id}`;
    recs.push({
      id,
      targetAsset: saturatedZone.parking_id,
      problemDetected: `Saturation (${saturatedZone.occupied}/${saturatedZone.capacity}) · ${saturatedZone.illegalCount} stationnement(s) illégal(ux)`,
      proposedIntervention: `Ajouter +2 places et rediriger les arrivées`,
      action: {
        kind: "expand_parking",
        parkingId: saturatedZone.parking_id,
        extraSpaces: 2,
      },
      expectedImpact: "Réduction des recherches de place et stationnements illégaux",
      priority: "P1",
      confidence: "high",
      explanation: `${saturatedZone.name} approche ou atteint sa capacité maximale.`,
      status: existingStatuses[id] ?? "pending",
    });
  }

  // 2. Fixed traffic signal causing queues or emergency delay
  const busySignal = [...signals].sort(
    (a, b) => b.nsQueue + b.ewQueue - (a.nsQueue + a.ewQueue)
  )[0];
  if (
    busySignal &&
    config.trafficControlMode === "fixed" &&
    busySignal.nsQueue + busySignal.ewQueue >= 2
  ) {
    const id = `REC-SIG-ADAPT`;
    recs.push({
      id,
      targetAsset: busySignal.id,
      problemDetected: `File de ${busySignal.nsQueue + busySignal.ewQueue} véhicules en contrôle fixe`,
      proposedIntervention: `Activer le contrôleur adaptatif sur les feux`,
      action: { kind: "switch_traffic_control", mode: "adaptive" },
      expectedImpact: "Équilibrage dynamique des phases NS/EW selon les files",
      priority: "P1",
      confidence: "high",
      explanation: `Le cycle fixe de 18 s allonge les temps d'attente à ${busySignal.name}.`,
      status: existingStatuses[id] ?? "pending",
    });
  }

  // 3. Bike/Scooter conflicts on main road without protected bike lane
  const activeConflicts = conflicts.filter((c) => c.lifecycle !== "RESOLVED");
  const road001HasBike = edges.some(
    (e) => e.roadId === "ROAD-001" && e.hasProtectedBikeLane
  );
  if (!road001HasBike && (activeConflicts.length > 0 || config.cyclingRoadSpacePercent < 5)) {
    const id = "REC-BIKE-ROAD-001";
    recs.push({
      id,
      targetAsset: "ROAD-001",
      problemDetected: `Boulevard principal sans piste cyclable protégée (${activeConflicts.length} conflits actifs)`,
      proposedIntervention: `Ajouter une piste cyclable protégée sur ROAD-001`,
      action: { kind: "add_bike_lane", roadId: "ROAD-001" },
      expectedImpact: "Séparation physique vélos/voitures et baisse des proxys de conflits",
      priority: "P2",
      confidence: "moderate",
      explanation: "La cohabitation directe sur l'axe principal génère des proximités TTC.",
      status: existingStatuses[id] ?? "pending",
    });
  }

  // 4. Persistent blocked agents due to closed road
  const blockedCount = agents.filter((a) => a.state === "BLOCKED").length;
  const closedEdge = edges.find((e) => e.isClosed);
  if (closedEdge && blockedCount > 0) {
    const id = `REC-REOPEN-${closedEdge.roadId}`;
    recs.push({
      id,
      targetAsset: closedEdge.roadId,
      problemDetected: `${blockedCount} agent(s) bloqués suite à la fermeture de ${closedEdge.roadId}`,
      proposedIntervention: `Rouvrir ${closedEdge.roadId} pour rétablir le graphe`,
      action: { kind: "reopen_road", roadId: closedEdge.roadId },
      expectedImpact: "Déblocage immédiat des agents et reprise des itinéraires",
      priority: "P1",
      confidence: "high",
      explanation: "Fermeture active empêchant le calcul d'itinéraire valide.",
      status: existingStatuses[id] ?? "pending",
    });
  }

  return recs.slice(0, 4);
}
