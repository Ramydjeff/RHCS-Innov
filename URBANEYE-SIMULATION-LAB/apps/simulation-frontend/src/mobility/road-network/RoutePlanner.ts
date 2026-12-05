import type { ParkingCategory, ParkingZone } from "../../world/ParkingInfrastructure";
import type { RoadEdge, RoadNode, RoutingMode } from "./types";

export function createSeededRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function findShortestPath(params: {
  nodes: Record<string, RoadNode>;
  edges: RoadEdge[];
  startId: string;
  goalId: string;
  mode: RoutingMode;
}): string[] {
  const { nodes, edges, startId, goalId, mode } = params;
  if (startId === goalId) return [startId];
  if (!nodes[startId] || !nodes[goalId]) return [];

  const open = new Set<string>([startId]);
  const cameFrom: Record<string, string> = {};
  const gScore: Record<string, number> = { [startId]: 0 };
  const fScore: Record<string, number> = {};

  const heuristic = (aId: string, bId: string) => {
    const a = nodes[aId];
    const b = nodes[bId];
    return Math.hypot(b.x - a.x, b.z - a.z);
  };
  fScore[startId] = heuristic(startId, goalId);

  const outgoingByNode: Record<string, RoadEdge[]> = {};
  edges.forEach((edge) => {
    if (edge.isClosed && mode !== "pedestrian" && mode !== "emergency") return;
    if (!outgoingByNode[edge.from]) outgoingByNode[edge.from] = [];
    outgoingByNode[edge.from].push(edge);
  });

  while (open.size > 0) {
    let current = "";
    let bestF = Infinity;
    open.forEach((id) => {
      const f = fScore[id] ?? Infinity;
      if (f < bestF) {
        bestF = f;
        current = id;
      }
    });

    if (!current) break;
    if (current === goalId) {
      const path: string[] = [current];
      while (cameFrom[current]) {
        current = cameFrom[current];
        path.unshift(current);
      }
      return path;
    }

    open.delete(current);
    const neighbors = outgoingByNode[current] ?? [];
    for (const edge of neighbors) {
      let weight = edge.lengthM;
      if (mode === "bicycle" || mode === "scooter") {
        weight *= edge.hasProtectedBikeLane ? 0.55 : 1.35;
      } else if (mode === "car" || mode === "delivery") {
        weight *= edge.roadType === "main" ? 0.9 : 1.05;
      }
      const tentativeG = (gScore[current] ?? Infinity) + weight;
      if (tentativeG < (gScore[edge.to] ?? Infinity)) {
        cameFrom[edge.to] = current;
        gScore[edge.to] = tentativeG;
        fScore[edge.to] = tentativeG + heuristic(edge.to, goalId);
        open.add(edge.to);
      }
    }
  }

  return [];
}

export function nearestNodeId(
  nodes: Record<string, RoadNode>,
  x: number,
  z: number
): string {
  let bestId = "N-2-2";
  let bestDist = Infinity;
  Object.values(nodes).forEach((node) => {
    const d = Math.hypot(node.x - x, node.z - z);
    if (d < bestDist) {
      bestDist = d;
      bestId = node.id;
    }
  });
  return bestId;
}

export function findAlternativeParking(
  zones: ParkingZone[],
  category: ParkingCategory,
  x: number,
  z: number,
  excludeId?: string
): ParkingZone | null {
  const candidates = zones.filter(
    (zItem) =>
      zItem.type === category &&
      zItem.parking_id !== excludeId &&
      zItem.available > 0 &&
      zItem.status !== "critical"
  );
  if (candidates.length === 0) return null;

  let best = candidates[0];
  let bestDist = Math.hypot(best.position[0] - x, best.position[2] - z);
  for (const c of candidates) {
    const d = Math.hypot(c.position[0] - x, c.position[2] - z);
    if (d < bestDist) {
      best = c;
      bestDist = d;
    }
  }
  return best;
}
