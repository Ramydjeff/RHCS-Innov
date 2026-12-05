export type UrbanStrategy =
  | "traditional"
  | "balanced"
  | "cycling_first"
  | "smart_mobility";

export interface MobilityScenarioConfig {
  id: string;
  name: string;
  version: string;
  strategy: UrbanStrategy;
  durationMinutes: number;
  timeStepSeconds: number;
  randomSeed: number;
  cyclingRoadSpacePercent: number;
  parkingCapacityLevel: number;
  additionalSpacesPerZone: number;
  trafficControlMode: "fixed" | "adaptive" | "ai_demo";
  protectedBikeLanes: boolean;
  dedicatedMotorcycleParking: boolean;
}

export interface BusStop {
  id: string;
  name: string;
  position: [number, number, number];
  nodeId: string;
}

export const DEFAULT_BALANCED_SCENARIO: MobilityScenarioConfig = {
  id: "URBANEYE-MOBILITY-BALANCED-001",
  name: "Balanced Mobility",
  version: "1.0",
  strategy: "balanced",
  durationMinutes: 60,
  timeStepSeconds: 1,
  randomSeed: 42,
  cyclingRoadSpacePercent: 5,
  parkingCapacityLevel: 2,
  additionalSpacesPerZone: 2,
  trafficControlMode: "adaptive",
  protectedBikeLanes: true,
  dedicatedMotorcycleParking: true,
};

export const STRATEGY_PRESETS: Record<
  UrbanStrategy,
  Partial<MobilityScenarioConfig> & { label: string; description: string }
> = {
  traditional: {
    label: "Traditional City",
    description: "Infrastructure initiale, feux fixes, 0% pistes cyclables",
    strategy: "traditional",
    cyclingRoadSpacePercent: 0,
    parkingCapacityLevel: 0,
    trafficControlMode: "fixed",
    protectedBikeLanes: false,
    dedicatedMotorcycleParking: false,
  },
  balanced: {
    label: "Balanced Mobility",
    description: "Équilibre multimodal, 5% cyclable, parking +4, feux adaptatifs",
    strategy: "balanced",
    cyclingRoadSpacePercent: 5,
    parkingCapacityLevel: 2,
    trafficControlMode: "adaptive",
    protectedBikeLanes: true,
    dedicatedMotorcycleParking: true,
  },
  cycling_first: {
    label: "Cycling-first",
    description: "Réseau cyclable continu (10%), priorité vélos & piétons",
    strategy: "cycling_first",
    cyclingRoadSpacePercent: 10,
    parkingCapacityLevel: 2,
    trafficControlMode: "adaptive",
    protectedBikeLanes: true,
    dedicatedMotorcycleParking: true,
  },
  smart_mobility: {
    label: "Smart Mobility",
    description: "Optimisation IA (démo), parking max (+6), réseau complet",
    strategy: "smart_mobility",
    cyclingRoadSpacePercent: 8,
    parkingCapacityLevel: 3,
    trafficControlMode: "ai_demo",
    protectedBikeLanes: true,
    dedicatedMotorcycleParking: true,
  },
};

export const BUS_STOPS: BusStop[] = [
  { id: "BUS-STOP-01", name: "Arrêt Boumediene Ouest", position: [-85, 0, 10.5], nodeId: "N-1-2" },
  { id: "BUS-STOP-02", name: "Arrêt Carrefour Central", position: [12, 0, 10.5], nodeId: "N-2-2" },
  { id: "BUS-STOP-03", name: "Arrêt Pôle Technologique", position: [96, 0, 10.5], nodeId: "N-3-2" },
];
