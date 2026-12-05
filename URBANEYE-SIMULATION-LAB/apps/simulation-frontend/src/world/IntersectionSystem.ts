export type SignalPhase =
  | "NS_GREEN"
  | "NS_YELLOW"
  | "ALL_RED_TO_EW"
  | "EW_GREEN"
  | "EW_YELLOW"
  | "ALL_RED_TO_NS";

export type TrafficControlMode = "fixed" | "adaptive" | "ai_demo";

export interface IntersectionSignal {
  id: string;
  nodeId: string;
  name: string;
  x: number;
  z: number;
  phase: SignalPhase;
  elapsedInPhaseS: number;
  minGreenS: number;
  maxGreenS: number;
  yellowS: number;
  allRedS: number;
  nsQueue: number;
  ewQueue: number;
  nsWaitS: number;
  ewWaitS: number;
  pedestrianWaiting: number;
  cyclistWaiting: number;
  busPriorityWaiting: boolean;
  emergencyWaiting: boolean;
  lastDecisionNote: string;
}

const SIGNALIZED_NODES: { id: string; nodeId: string; name: string; x: number; z: number }[] = [
  { id: "SIG-01", nodeId: "N-2-2", name: "Carrefour Central ALN / Boumediene", x: 0, z: 0 },
  { id: "SIG-02", nodeId: "N-1-2", name: "Carrefour El Djorf / Boumediene", x: -85, z: 0 },
  { id: "SIG-03", nodeId: "N-3-2", name: "Carrefour Pôle Est / Boumediene", x: 85, z: 0 },
  { id: "SIG-04", nodeId: "N-2-1", name: "Carrefour ALN / Rocade Nord", x: 0, z: -85 },
  { id: "SIG-05", nodeId: "N-2-3", name: "Carrefour ALN / Avenue Sud", x: 0, z: 85 },
  { id: "SIG-06", nodeId: "N-3-1", name: "Carrefour Zone Tech Nord-Est", x: 85, z: -85 },
];

export function createInitialSignals(): IntersectionSignal[] {
  return SIGNALIZED_NODES.map((node, index) => ({
    ...node,
    phase: index % 2 === 0 ? "NS_GREEN" : "EW_GREEN",
    elapsedInPhaseS: (index * 3) % 10,
    minGreenS: 8,
    maxGreenS: 26,
    yellowS: 2,
    allRedS: 1,
    nsQueue: 0,
    ewQueue: 0,
    nsWaitS: 0,
    ewWaitS: 0,
    pedestrianWaiting: 0,
    cyclistWaiting: 0,
    busPriorityWaiting: false,
    emergencyWaiting: false,
    lastDecisionNote: "Cycle initialisé",
  }));
}

export function isAxisGreen(phase: SignalPhase, axis: "NS" | "EW"): boolean {
  if (axis === "NS") return phase === "NS_GREEN";
  return phase === "EW_GREEN";
}
