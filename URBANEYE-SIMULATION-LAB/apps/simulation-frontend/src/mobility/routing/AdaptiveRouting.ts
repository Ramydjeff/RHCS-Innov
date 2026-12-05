import type { MobilityAgent } from "../agents/AgentTypes";
import type { RoadEdge, RoadNode, RoutingMode } from "../road-network";

export type EdgeCongestionMap = Record<string, number>;

export function buildEdgeCongestionMap(
  agents: MobilityAgent[],
  edges: RoadEdge[]
): EdgeCongestionMap {
  const counts: Record<string, { total: number; waiting: number }> = {};
  for (const agent of agents) {
    if (agent.type === "pedestrian") continue;
    if (agent.state === "PARKING" || agent.state === "ARRIVED") continue;
    const f = agent.route[agent.routeIndex];
    const t = agent.route[agent.routeIndex + 1];
    if (!f || !t) continue;
    const key = `${f}->${t}`;
    const entry = counts[key] ?? { total: 0, waiting: 0 };
    entry.total += 1;
    if (agent.state === "WAITING" || agent.speedMs < 2.0) entry.waiting += 1;
    counts[key] = entry;
  }

  const congestionMap: EdgeCongestionMap = {};
  for (const edge of edges) {
    const key = `${edge.from}->${edge.to}`;
    const entry = counts[key];
    if (!entry) {
      congestionMap[key] = 0;
    } else {
      const cap = Math.max(1, edge.capacityVehicles);
      const densityRatio = entry.total / cap;
      const waitPenalty = (entry.waiting / cap) * 0.6;
      congestionMap[key] = Math.min(1, densityRatio + waitPenalty);
    }
  }
  return congestionMap;
}

export function isEdgeAccessible(edge: RoadEdge, mode: RoutingMode): boolean {
  if (edge.allowedModes.length > 0 && !edge.allowedModes.includes(mode)) {
    return false;
  }
  if (edge.isClosed && mode !== "pedestrian" && mode !== "emergency") {
    return false;
  }
  return true;
}

/**
 * Congestion-aware A* pathfinder computing travel-time + mode-compatible costs.
 */
export function findAdaptivePath(params: {
  nodes: Record<string, RoadNode>;
  edges: RoadEdge[];
  startId: string;
  goalId: string;
  mode: RoutingMode;
  congestionMap?: EdgeCongestionMap;
}): string[] {
  const { nodes, edges, startId, goalId, mode, congestionMap } = params;
  if (startId === goalId) return [startId];
  if (!nodes[startId] || !nodes[goalId]) return [];

  const open = new Set<string>([startId]);
  const cameFrom: Record<string, string> = {};
  const gScore: Record<string, number> = { [startId]: 0 };
  const fScore: Record<string, number> = {};

  const heuristic = (aId: string, bId: string) => {
    const a = nodes[aId];
    const b = nodes[bId];
    return Math.hypot(b.x - a.x, b.z - a.z) / 14;
  };
  fScore[startId] = heuristic(startId, goalId);

  const outgoingByNode: Record<string, RoadEdge[]> = {};
  for (const edge of edges) {
    if (edge.lengthM <= 0) continue;
    if (!isEdgeAccessible(edge, mode)) continue;
    if (!outgoingByNode[edge.from]) outgoingByNode[edge.from] = [];
    outgoingByNode[edge.from].push(edge);
  }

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
      const edgeKey = `${edge.from}->${edge.to}`;
      const congestion = congestionMap?.[edgeKey] ?? edge.congestionLevel ?? 0;
      const baseTime = edge.lengthM / Math.max(1, edge.speedLimitMs);
      let cost = baseTime * (1 + congestion * 1.8);

      if (mode === "bicycle" || mode === "scooter") {
        cost *= edge.hasProtectedBikeLane ? 0.55 : 1.4;
      } else if (mode === "bus") {
        cost *= edge.hasBusLane ? 0.72 : 1.05;
      } else if (mode === "car" || mode === "delivery") {
        cost *= edge.roadType === "main" ? 0.9 : 1.05;
      } else if (mode === "emergency") {
        cost = baseTime * (1 + congestion * 0.2);
      }

      const tentativeG = (gScore[current] ?? Infinity) + cost;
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

export function routeHasClosedEdge(
  route: string[],
  startIdx: number,
  edgeLookup: Map<string, RoadEdge>,
  mode: RoutingMode
): boolean {
  for (let i = startIdx; i < route.length - 1; i++) {
    const e = edgeLookup.get(`${route[i]}->${route[i + 1]}`);
    if (!e || !isEdgeAccessible(e, mode)) return true;
  }
  return false;
}
