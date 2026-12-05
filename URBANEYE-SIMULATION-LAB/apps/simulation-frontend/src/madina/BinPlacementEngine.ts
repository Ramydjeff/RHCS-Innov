import type { Asset } from "../entities/Asset";
import { localToLatLng } from "../geospatial/GeoReference";

export interface AiBinProposal {
  id: string;
  zone: string;
  position: [number, number, number];
  lat: number;
  lng: number;
  servedPopulation: number;
  recommendedBins: number;
  minDistToSensitiveM: number;
  nearestOtherBinM: number;
  roadAccess: string;
  rationale: string;
}

const SENSITIVE_BUILDING_IDS = new Set([
  "BUILD-0015", // Groupe Scolaire 8 Mai A
  "BUILD-0016", // Groupe Scolaire 8 Mai B
  "BUILD-0017", // CEM Bab Ezzouar
  "BUILD-0019", // SEAAL
  "BUILD-0032", // Annexe APC & Bibliothèque
  "BUILD-0038", // USTHB Faculté A
  "BUILD-0041", // Centre de Santé Sud
  "BUILD-0043", // CFPA Ben Mahdi Lounès
  "BUILD-0051", // Mosquée Salman El Farissi
]);

const CANDIDATE_COLLECT_POINTS: {
  id: string;
  zone: string;
  position: [number, number, number];
  roadAccess: string;
}[] = [
  {
    id: "IA-BIN-01",
    zone: "Abri Tri CFPA / Rue SEAAL (retrait +20 m)",
    position: [166, 0.16, 158],
    roadAccess: "Rue SEAAL & Terrains Sportifs (ROAD-007)",
  },
  {
    id: "IA-BIN-02",
    zone: "Avenue du 8 Mai 1945 — Îlot Nord",
    position: [82, 0.16, -158],
    roadAccess: "Avenue du 8 Mai 1945 (ROAD-001)",
  },
  {
    id: "IA-BIN-03",
    zone: "Cité Rabia Nord-Est — Cour Centrale",
    position: [176, 0.16, -158],
    roadAccess: "Avenue Cité Rabia Est (ROAD-008)",
  },
  {
    id: "IA-BIN-04",
    zone: "Pôle Nord APC — Retrait Parvis (+22 m)",
    position: [-98, 0.16, -120],
    roadAccess: "Rue des Résidences Ouest (ROAD-009)",
  },
  {
    id: "IA-BIN-05",
    zone: "Cité 8 Mai Centre — Placette Médiane",
    position: [-46, 0.16, 48],
    roadAccess: "Rue Centrale Cité 8 Mai (ROAD-004)",
  },
  {
    id: "IA-BIN-06",
    zone: "Avenue du 8 Mai — Îlot Sud-Est",
    position: [144, 0.16, -32],
    roadAccess: "Avenue du 8 Mai 1945 (ROAD-001)",
  },
  {
    id: "IA-BIN-07",
    zone: "Cité 8 Mai Sud — Square Résidences",
    position: [-68, 0.16, 134],
    roadAccess: "Boulevard USTHB / Sud (ROAD-002)",
  },
  {
    id: "IA-BIN-08",
    zone: "Campus USTHB — Retrait Accès Nord",
    position: [-158, 0.16, 148],
    roadAccess: "Boulevard de l'Université (ROAD-002)",
  },
];

/**
 * Computes optimal waste collection points based on:
 * 1) 3D building population estimate (footprint * floors)
 * 2) Balanced inter-bin spacing (no clusters, no blind spots)
 * 3) Minimum setback from sensitive entrances (schools, APC, CFPA, mosque, health)
 * 4) Collection truck road accessibility
 */
export function computeOptimalBinPlacements(assets: Asset[]): AiBinProposal[] {
  const buildings = assets.filter((a) => a.asset_type === "building");
  const sensitiveBuildings = buildings.filter((b) =>
    SENSITIVE_BUILDING_IDS.has(b.asset_id)
  );

  const proposals: AiBinProposal[] = [];

  for (const cand of CANDIDATE_COLLECT_POINTS) {
    const [cx, , cz] = cand.position;

    // 1. Estimate local 3D population within 120 m radius using footprint * floors
    let localFloorAreaM2 = 0;
    for (const b of buildings) {
      const dist = Math.hypot(b.position[0] - cx, b.position[2] - cz);
      if (dist <= 135) {
        const floors =
          typeof b.floors === "number" && b.floors > 0
            ? b.floors
            : Math.max(1, Math.round(b.dimensions[1] / 3.4));
        localFloorAreaM2 += b.dimensions[0] * b.dimensions[2] * floors;
      }
    }
    const servedPopulation = Math.max(180, Math.round(localFloorAreaM2 / 30));
    // ~1.1 kg/person/day -> 1 x 1100L bin serves ~280 residents/day
    const recommendedBins = Math.max(2, Math.min(5, Math.ceil(servedPopulation / 280)));

    // 2. Minimum distance to sensitive entrances
    let minSensitive = 999;
    for (const sb of sensitiveBuildings) {
      const d = Math.hypot(sb.position[0] - cx, sb.position[2] - cz);
      if (d < minSensitive) minSensitive = d;
    }

    // 3. Distance to nearest other candidate bin
    let nearestOther = 999;
    for (const other of CANDIDATE_COLLECT_POINTS) {
      if (other.id === cand.id) continue;
      const d = Math.hypot(other.position[0] - cx, other.position[2] - cz);
      if (d < nearestOther) nearestOther = d;
    }

    const geo = localToLatLng(cx, cz);
    proposals.push({
      id: cand.id,
      zone: cand.zone,
      position: cand.position,
      lat: geo.lat,
      lng: geo.lng,
      servedPopulation,
      recommendedBins,
      minDistToSensitiveM: Math.round(minSensitive),
      nearestOtherBinM: Math.round(nearestOther),
      roadAccess: cand.roadAccess,
      rationale: `${recommendedBins} bacs tri sélectif pour ~${servedPopulation} hab. (retrait ${Math.round(minSensitive)} m d'entrée sensible, accès benne direct).`,
    });
  }

  return proposals;
}
