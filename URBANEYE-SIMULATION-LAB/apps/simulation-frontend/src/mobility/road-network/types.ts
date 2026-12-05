export type RoadCategory = "main" | "secondary";

export type RoutingMode =
  | "car"
  | "motorcycle"
  | "bicycle"
  | "scooter"
  | "bus"
  | "pedestrian"
  | "delivery"
  | "emergency";

export interface RoadNode {
  id: string;
  x: number;
  z: number;
  gridX: number;
  gridZ: number;
}

export interface RoadEdge {
  id: string;
  roadId: string;
  from: string;
  to: string;
  lengthM: number;
  roadWidthM: number;
  lanes: number;
  capacityVehicles: number;
  congestionLevel: number;
  speedLimitMs: number;
  roadType: RoadCategory;
  isOneWay: boolean;
  hasBusLane: boolean;
  hasProtectedBikeLane: boolean;
  bikeLaneWidthM: number;
  bikeLaneCapacity: number;
  allowedModes: RoutingMode[];
  isClosed: boolean;
  /** Unit direction vector along edge */
  dirX: number;
  dirZ: number;
  /** Right-hand normal vector for lane offsets */
  rightX: number;
  rightZ: number;
}

export interface RoadNetworkSummary {
  roadId: string;
  edgeCount: number;
  speedLimitKmh: number;
  isOneWay: boolean;
  hasBusLane: boolean;
  hasProtectedBikeLane: boolean;
  capacityVehicles: number;
  congestionLevel: number;
  isClosed: boolean;
}
