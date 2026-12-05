import type { AssetStatus } from "../assets/asset.types";
import type { UrbanProblem } from "../madina/types";
import { enrichVerifiedProblem } from "./GeoReference";

export interface FieldUpdateRecord {
  id: string;
  timestamp: string;
  source: string;
  operator: string;
  summary: string;
  targetId: string;
  kind: "new_problem" | "building_floors" | "asset_status" | "problem_resolved";
}

export interface FieldSurveyBatch {
  id: string;
  title: string;
  source: string;
  date: string;
  description: string;
  buildingFloorUpdates: { assetId: string; floors: number; usage?: string }[];
  assetStatusUpdates: { assetId: string; status: AssetStatus; note: string }[];
  newProblems: UrbanProblem[];
}

export const FIELD_SURVEY_BATCHES: FieldSurveyBatch[] = [
  {
    id: "BATCH-CADASTRE-01",
    title: "Lot 1 · Relevé bâti & voirie (APC / Cadastre)",
    source: "Cadastre Urbain + Relevé terrain APC Bab Ezzouar",
    date: "05/12/2026 · 14:20",
    description:
      "Complète le nombre d'étages des bâtiments périphériques (BUILD-0036, BUILD-0042) et ajoute 2 anomalies voirie/éclairage vérifiées sur le terrain.",
    buildingFloorUpdates: [
      { assetId: "BUILD-0036", floors: 3, usage: "Activités & Services (vérifié)" },
      { assetId: "BUILD-0042", floors: 3, usage: "Infrastructure technique (vérifié)" },
    ],
    assetStatusUpdates: [
      {
        assetId: "INT-5",
        status: "warning",
        note: "Marquage usé constaté lors du relevé terrain carrefour central Cité 8 Mai.",
      },
    ],
    newProblems: [
      enrichVerifiedProblem({
        id: "PROB-023",
        type: "pothole",
        title: "Affaissement bordure — Carrefour 8 Mai × Rue Nord",
        position: [108, 0, -95],
        dimensions: [5.4, 0.14, 4.4],
        severity: 0.87,
        accessibilityWeight: 1.4,
        estimatedCostDzd: 360000,
        photoId: "TERRAIN-BEZ-23",
        zone: "Intersection INT-1 (Avenue 8 Mai / Rue Nord)",
        roadId: "ROAD-001",
        fix: "Reprise enrobé carrefour + nivellement grille pluviale",
        verifiedBy: "Brigade Voirie APC Bab Ezzouar",
        verifiedAt: "05/12/2026",
        sourceType: "Relevé terrain géolocalisé (Lot 1)",
      }),
      enrichVerifiedProblem({
        id: "PROB-024",
        type: "broken_streetlight",
        title: "Mât d'éclairage éteint — Avenue du 8 Mai 1945",
        position: [122, 0.16, -90],
        dimensions: [1.8, 7.8, 1.8],
        severity: 0.81,
        accessibilityWeight: 1.35,
        estimatedCostDzd: 215000,
        photoId: "TERRAIN-BEZ-24",
        zone: "Avenue du 8 Mai 1945 (LAMP-0003)",
        roadId: "ROAD-001",
        fix: "Remplacement module LED & fusible pied de mât",
        verifiedBy: "Unité Éclairage Public (ERMA)",
        verifiedAt: "05/12/2026",
        sourceType: "Audit nocturne vérifié (Lot 1)",
      }),
    ],
  },
  {
    id: "BATCH-SALUBRITE-02",
    title: "Lot 2 · Audit propreté & espaces publics (Netcom)",
    source: "Régie Propreté Netcom + Service Environnement Wilaya 16",
    date: "05/12/2026 · 16:45",
    description:
      "Intègre un relevé de dépôt encombrant vérifié sur l'Esplanade Campus NW et met à jour le point de collecte BIN-0013.",
    buildingFloorUpdates: [],
    assetStatusUpdates: [
      {
        assetId: "BIN-0013",
        status: "critical",
        note: "Saturation confirmée à 94% lors du passage de collecte.",
      },
    ],
    newProblems: [
      enrichVerifiedProblem({
        id: "PROB-025",
        type: "overflowing_bin",
        title: "Point collecte saturé — Esplanade Campus NW",
        position: [-108, 0.16, -206],
        dimensions: [3.2, 1.5, 2.0],
        severity: 0.83,
        accessibilityWeight: 1.3,
        estimatedCostDzd: 185000,
        photoId: "TERRAIN-BEZ-25",
        zone: "Esplanade Campus Nord-Ouest (BIN-0021)",
        relocateTo: [-118, 0.16, -214],
        fix: "Ajout caisson tri sélectif + collecte biquotidienne",
        verifiedBy: "Régie Propreté Urbaine (Netcom)",
        verifiedAt: "05/12/2026",
        sourceType: "Relevé terrain géolocalisé (Lot 2)",
      }),
    ],
  },
];
