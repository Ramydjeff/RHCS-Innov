export const NETWORK_GRID_COORDS = [-175, -85, 0, 85, 175] as const;

export interface RoadCorridorMeta {
  roadId: string;
  widthM: number;
  lanes: number;
  type: "main" | "secondary";
  isOneWay: boolean;
  oneWayReversed?: boolean;
  hasBusLane: boolean;
  bikePriorityRank: number;
}

export const ROAD_CORRIDORS: Record<string, RoadCorridorMeta> = {
  "ROAD-001": { roadId: "ROAD-001", widthM: 18, lanes: 4, type: "main", isOneWay: false, hasBusLane: true, bikePriorityRank: 1 },
  "ROAD-002": { roadId: "ROAD-002", widthM: 16, lanes: 4, type: "main", isOneWay: false, hasBusLane: true, bikePriorityRank: 2 },
  "ROAD-005": { roadId: "ROAD-005", widthM: 12, lanes: 2, type: "secondary", isOneWay: false, hasBusLane: false, bikePriorityRank: 3 },
  "ROAD-006": { roadId: "ROAD-006", widthM: 12, lanes: 2, type: "secondary", isOneWay: false, hasBusLane: false, bikePriorityRank: 4 },
  // One-way urban couplet on secondary NS streets (El Djorf southbound, Pole Est northbound)
  "ROAD-003": { roadId: "ROAD-003", widthM: 12, lanes: 2, type: "secondary", isOneWay: true, oneWayReversed: false, hasBusLane: false, bikePriorityRank: 5 },
  "ROAD-004": { roadId: "ROAD-004", widthM: 12, lanes: 2, type: "secondary", isOneWay: true, oneWayReversed: true, hasBusLane: false, bikePriorityRank: 6 },
  "ROAD-007": { roadId: "ROAD-007", widthM: 12, lanes: 2, type: "secondary", isOneWay: false, hasBusLane: false, bikePriorityRank: 7 },
  "ROAD-008": { roadId: "ROAD-008", widthM: 12, lanes: 2, type: "secondary", isOneWay: false, hasBusLane: false, bikePriorityRank: 8 },
  "ROAD-009": { roadId: "ROAD-009", widthM: 12, lanes: 2, type: "secondary", isOneWay: false, hasBusLane: false, bikePriorityRank: 9 },
  "ROAD-010": { roadId: "ROAD-010", widthM: 12, lanes: 2, type: "secondary", isOneWay: false, hasBusLane: false, bikePriorityRank: 10 },
};

export function horizontalRoadIdForZ(z: number): string {
  if (z === 0) return "ROAD-001";
  if (z === -85) return "ROAD-005";
  if (z === 85) return "ROAD-006";
  if (z === -175) return "ROAD-007";
  return "ROAD-008";
}

export function verticalRoadIdForX(x: number): string {
  if (x === 0) return "ROAD-002";
  if (x === -85) return "ROAD-003";
  if (x === 85) return "ROAD-004";
  if (x === -175) return "ROAD-009";
  return "ROAD-010";
}
