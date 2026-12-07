import type { SceneCompareMode } from "./types";

export type MiniProjectCategory = "urban" | "iot";

export interface IotBuildingDetails {
  buildingId: string;
  buildingName: string;
  floor: string;
  unitNumber: string;
  sensorId: string;
  sensorTypes: string[];
  readingLabel: string;
  aiDispatches: Array<{
    actor: string;
    channel: string;
    detail: string;
  }>;
}

export interface VisionUrbainMiniProject {
  id: string;
  category: MiniProjectCategory;
  shortLabel: string;
  badge: string;
  title: string;
  problemId: string;
  zone: string;
  costLabel: string;
  impactLabel: string;
  cam: { yaw: number; pitch: number; dist: number };
  mapCamera: {
    position: [number, number, number];
    target: [number, number, number];
  };
  withoutDesc: string;
  withDesc: string;
  withoutBullets: string[];
  withBullets: string[];
  recommendedSplitRatio: number;
  iotDetails?: IotBuildingDetails;
}

export const VISION_URBAIN_MINI_PROJECTS: VisionUrbainMiniProject[] = [
  {
    id: "ex1",
    category: "urban",
    shortLabel: "1 · École",
    badge: "Scène 1 — Sécurité scolaire",
    title: "Passage piéton absent à côté d'une école",
    problemId: "PROB-009",
    zone: "Groupe Scolaire 8 Mai (ROAD-004)",
    costLabel: "290 000 DA",
    impactLabel: "Gravité 95 % · Zone 30",
    cam: { yaw: -0.2, pitch: 0.56, dist: 21.5 },
    mapCamera: {
      position: [62, 22, 84],
      target: [36, 1.5, 55],
    },
    withoutDesc:
      "SANS l'idée : aucun marquage au sol devant l'école, véhicules rapides : les élèves traversent en danger entre les voitures.",
    withDesc:
      "AVEC Madina Twin : signalement GPS + détection CV → passage zébré haute visibilité + panneau scolaire + ralentisseur normé zone 30.",
    withoutBullets: ["0 passage zébré", "Vitesse non régulée", "Sortie élèves exposée"],
    withBullets: ["Zébré haute visibilité", "Zone 30 + panneau", "Ralentisseur normé"],
    recommendedSplitRatio: 0.5,
  },
  {
    id: "ex2",
    category: "urban",
    shortLabel: "2 · Dos-d'âne",
    badge: "Scène 2 — Régulation des dos-d'âne",
    title: "Dos-d'âne posés partout de façon aléatoire vs Norme ciblée",
    problemId: "PROB-010",
    zone: "Rue Centrale Cité 8 Mai (ROAD-004)",
    costLabel: "340 000 DA",
    impactLabel: "Gravité 82 % · Fluidité",
    cam: { yaw: 0.15, pitch: 0.56, dist: 22.5 },
    mapCamera: {
      position: [112, 22, 84],
      target: [86, 1.5, 55],
    },
    withoutDesc:
      "SANS l'idée : 4 dos-d'âne (« doudane ») anarchiques, non normés et sans peinture tous les quelques mètres → blocages, secousses et casse mécanique.",
    withDesc:
      "AVEC Madina Twin : audit CV + GPS des ralentisseurs → suppression des dos-d'âne inutiles, 1 seul ralentisseur normé à chevrons au point critique.",
    withoutBullets: ["4 bosses non normées", "Aucune signalisation", "Congestion & casse"],
    withBullets: ["Suppression des doublons", "1 ralentisseur normé", "Peinture chevrons jaunes"],
    recommendedSplitRatio: 0.5,
  },
  {
    id: "ex3",
    category: "urban",
    shortLabel: "3 · Nids-de-poule",
    badge: "Scène 3 — Voirie & nids-de-poule",
    title: "Routes cassées, crevasses et nids-de-poule multiples (PROB-001)",
    problemId: "PROB-001",
    zone: "Avenue du 8 Mai 1945 (ROAD-001)",
    costLabel: "450 000 DA",
    impactLabel: "Gravité 90 % · +26 % fluidité",
    cam: { yaw: 0.16, pitch: 0.55, dist: 21.5 },
    mapCamera: {
      position: [158, 22, -32],
      target: [132, 1.2, -58],
    },
    withoutDesc:
      "SANS l'idée : chaussée défoncée à plusieurs endroits (5,5 × 4,2 m), freinage brutal des voitures, zigzags dangereux et surconsommation CO₂.",
    withDesc:
      "AVEC Madina Twin : détection YOLOv8-RoadDamage (91 %) + GPS → priorité #1 et réfection enrobé (450 000 DA) → chaussée neuve fluide.",
    withoutBullets: ["Cratère 5,5 × 4,2 m", "Freinages brutaux", "Surconsommation CO₂"],
    withBullets: ["Détection IA 91 %", "Enrobé neuf 35 m²", "+26 % fluidité estimée"],
    recommendedSplitRatio: 0.5,
  },
  {
    id: "ex4",
    category: "urban",
    shortLabel: "4 · Poubelles",
    badge: "Scène 4 — Propreté & entrées publiques",
    title: "Bacs à ordures devant l'entrée Bibliothèque & Daïra (PROB-003)",
    problemId: "PROB-003",
    zone: "Entrée Bibliothèque / APC",
    costLabel: "180 000 DA",
    impactLabel: "Impact/Coût #1 · +24 m",
    cam: { yaw: -0.22, pitch: 0.55, dist: 22.5 },
    mapCamera: {
      position: [-60, 24, -80],
      target: [-90, 1.5, -111],
    },
    withoutDesc:
      "SANS l'idée : 2 bacs saturés restent collés devant la porte d'entrée (odeurs, passage obstrué, aucun suivi géolocalisé).",
    withDesc:
      "AVEC Madina Twin : l'IA calcule le meilleur emplacement selon la distance entre bacs, les bâtiments sensibles et la population 3D → déplacement à +24 m dans un abri tri sélectif.",
    withoutBullets: ["Bacs collés à l'entrée", "Passage obstrué", "Déchets débordants"],
    withBullets: ["Entrée 100 % dégagée", "Abri tri sélectif +24 m", "Placement IA optimal"],
    recommendedSplitRatio: 0.5,
  },
  {
    id: "ex5",
    category: "urban",
    shortLabel: "5 · Trottoir PMR",
    badge: "Scène 5 — Accessibilité & trottoirs PMR",
    title: "Trottoir fissuré et bloqué — Axe Bibliothèque (PROB-002)",
    problemId: "PROB-002",
    zone: "Annexe APC / Bibliothèque Nord",
    costLabel: "620 000 DA",
    impactLabel: "Poids PMR 1,50 · Accès continu",
    cam: { yaw: -0.24, pitch: 0.56, dist: 21.0 },
    mapCamera: {
      position: [-36, 20, -78],
      target: [-62, 1.2, -104],
    },
    withoutDesc:
      "SANS l'idée : dalle cassée sur 12 m devant l'annexe universitaire — fauteuils roulants et piétons bloqués obligés de descendre sur la route.",
    withDesc:
      "AVEC Madina Twin : poids accessibilité PMR maximal (1,50) → dalle béton continue + rampe chanfreinée (620 000 DA) → passage sécurisé.",
    withoutBullets: ["Dalle cassée sur 12 m", "Fauteuil PMR bloqué", "Piétons sur chaussée"],
    withBullets: ["Poids PMR 1,50", "Dalle continue + rampe", "Bande podotactile jaune"],
    recommendedSplitRatio: 0.5,
  },
  {
    id: "iot1",
    category: "iot",
    shortLabel: "6 · IoT Gaz & Feu",
    badge: "IoT Sécurité 1 — Capteurs Gaz & Incendie",
    title: "Fuite de gaz & départ d'incendie — Tour C1 (4ᵉ Étage · Appt N° 14)",
    problemId: "PROB-006",
    zone: "Cité 8 Mai · Tour Centrale C1",
    costLabel: "IoT < 1 sec",
    impactLabel: "Étage 4 · Appt N° 14",
    cam: { yaw: -0.26, pitch: 0.48, dist: 23.0 },
    mapCamera: {
      position: [-20, 30, -24],
      target: [-56, 13, -58],
    },
    withoutDesc:
      "SANS l'idée : fuite de gaz ou fumée non localisée (étage et N° maison inconnus), voisins non prévenus, pompiers arrivant sans plan exact.",
    withDesc:
      "AVEC Madina Twin : capteur IoT Gaz/Incendie transmet la position exacte (Tour C1 · 4ᵉ Étage · Appt 14). L'IA coupe le gaz et appelle Pompiers, Police, Responsable et Citoyens de l'immeuble.",
    withoutBullets: [
      "Étage & N° maison inconnus",
      "Risque explosion immeuble",
      "Habitants non alertés",
    ],
    withBullets: [
      "Pin 3D : Étage 4 · Appt 14",
      "Appel auto Pompiers & Police",
      "SMS/Appel Responsable & Citoyens",
    ],
    recommendedSplitRatio: 0.5,
    iotDetails: {
      buildingId: "BUILD-0023",
      buildingName: "Cité 8 Mai — Tour Centrale C1 (8 étages)",
      floor: "4ᵉ Étage",
      unitNumber: "Appt N° 14",
      sensorId: "IOT-GAZ-FEU-414",
      sensorTypes: ["Capteur Gaz CH₄", "Capteur Incendie / Fumée"],
      readingLabel: "Gaz 18% LIE · Temp. 78 °C",
      aiDispatches: [
        {
          actor: "Protection Civile / Pompiers",
          channel: "Appel auto 14 + Fiche 3D",
          detail: "Accès Tour C1 · Étage 4 · Appt N° 14 + coupure gaz",
        },
        {
          actor: "Police / Sûreté Nationale",
          channel: "Alerte 17 + Périmètre",
          detail: "Sécurisation périmètre rue & évacuation",
        },
        {
          actor: "Responsable / Syndic Tour C1",
          channel: "Appel vocal + Dashboard",
          detail: "Ouverture accès secours & coupure colonne",
        },
        {
          actor: "Citoyens (Appts 01 à 32)",
          channel: "Appel & SMS géolocalisé",
          detail: "Consigne évacuation immédiate par escalier Est",
        },
      ],
    },
  },
  {
    id: "iot2",
    category: "iot",
    shortLabel: "7 · IoT Eau & Inond.",
    badge: "IoT Sécurité 2 — Fuite d'Eau & Inondation",
    title: "Fuite colonne d'eau & inondation sous-sol — Bloc B (2ᵉ Étage · Appt N° 08)",
    problemId: "PROB-001",
    zone: "Avenue 8 Mai Ouest 2 · Bloc B",
    costLabel: "IoT Temps Réel",
    impactLabel: "Étage 2 · Appt N° 08",
    cam: { yaw: 0.24, pitch: 0.48, dist: 23.0 },
    mapCamera: {
      position: [96, 26, -98],
      target: [58, 7, -134],
    },
    withoutDesc:
      "SANS l'idée : rupture de canalisation cachée pendant des heures → inondation du sous-sol, court-circuit armoire électrique et dégâts dans les appartements.",
    withDesc:
      "AVEC Madina Twin : capteur IoT Eau/Inondation localise Bloc B · 2ᵉ Étage · Appt 08 + Sous-sol. L'IA ferme l'électrovanne et alerte Pompiers, SEAAL, Responsable et Citoyens.",
    withoutBullets: [
      "Sous-sol inondé (18 cm)",
      "Origine fuite introuvable",
      "Risque électrique général",
    ],
    withBullets: [
      "Pin 3D : Étage 2 · Appt 08",
      "Électrovanne fermée par IA",
      "Alerte Pompiers + Responsable + Citoyens",
    ],
    recommendedSplitRatio: 0.5,
    iotDetails: {
      buildingId: "BUILD-0006",
      buildingName: "Barre Avenue 8 Mai Ouest 2 (6 étages)",
      floor: "2ᵉ Étage & Sous-sol",
      unitNumber: "Appt N° 08",
      sensorId: "IOT-EAU-INOND-208",
      sensorTypes: ["Capteur Fuite d'Eau", "Capteur Niveau Inondation"],
      readingLabel: "Débit +42 L/min · Niveau 18 cm",
      aiDispatches: [
        {
          actor: "Pompiers & SEAAL Urgences",
          channel: "Dispatch auto + Plan vanne",
          detail: "Pompage sous-sol + réparation colonne Appt 08",
        },
        {
          actor: "Police / Sécurité Quartier",
          channel: "Notification périmètre",
          detail: "Protection accès parking & armoire Sonelgaz",
        },
        {
          actor: "Responsable Immeuble Bloc B",
          channel: "Appel prioritaire IA",
          detail: "Validation coupure vanne colonne B2",
        },
        {
          actor: "Citoyens (Étages 0 à 6)",
          channel: "Alerte app & SMS bâtiment",
          detail: "Évacuation véhicules sous-sol + coupure préventive",
        },
      ],
    },
  },
  {
    id: "iot3",
    category: "iot",
    shortLabel: "8 · IoT Supermarché",
    badge: "IoT Commerce — Supermarché & Magasins",
    title: "Alerte multi-capteurs (Incendie / Gaz / Eau) — Supermarché RDC Magasin N° 03",
    problemId: "PROB-020",
    zone: "Galerie Avenue 8 Mai · Supermarché Sud-Est",
    costLabel: "IoT Multi-Zones",
    impactLabel: "RDC · Magasin N° 03",
    cam: { yaw: -0.18, pitch: 0.48, dist: 23.0 },
    mapCamera: {
      position: [232, 26, 38],
      target: [194, 6, 2],
    },
    withoutDesc:
      "SANS l'idée : départ d'incendie ou fuite gaz/eau en réserve du supermarché non détecté → clients piégés au RDC et fumées montant vers les étages 1 à 5.",
    withDesc:
      "AVEC Madina Twin : capteur IoT signale exactement RDC · Magasin N° 03 (Réserve B). L'IA appelle Pompiers + Police, prévient le gérant du magasin et évacue les habitants des étages 1–5.",
    withoutBullets: [
      "Sinistre réserve non localisé",
      "Clients supermarché exposés",
      "Habitants étages sup. ignorés",
    ],
    withBullets: [
      "Pin 3D : RDC · Magasin N° 03",
      "Pompiers + Police sur place",
      "Alerte Gérant + Clients + Étages 1-5",
    ],
    recommendedSplitRatio: 0.5,
    iotDetails: {
      buildingId: "BUILD-0004",
      buildingName: "Galerie & Résidence 8 Mai Sud-Est 4 (RDC + 5 étages)",
      floor: "RDC Commercial (Réserve B)",
      unitNumber: "Magasin N° 03 (Supermarché)",
      sensorId: "IOT-SUP-MULTI-003",
      sensorTypes: ["Capteur Incendie", "Capteur Gaz", "Capteur Eau / Inondation"],
      readingLabel: "Fumée 84% · Gaz 12% LIE · Eau RDC",
      aiDispatches: [
        {
          actor: "Pompiers (Protection Civile)",
          channel: "Appel auto 14 + Plan RDC",
          detail: "Accès direct Magasin N° 03 · Entrée Réserve B",
        },
        {
          actor: "Police Nationale",
          channel: "Alerte 17 + Régulation",
          detail: "Bouclage avenue & évacuation clients supermarché",
        },
        {
          actor: "Gérant Supermarché & Syndic",
          channel: "Appel vocal + Sirène IoT",
          detail: "Coupure générale tableau électrique & gaz",
        },
        {
          actor: "Citoyens (Étages 1 à 5)",
          channel: "SMS & Appel immeuble",
          detail: "Alerte fumée RDC : sortie par cage B sécurisée",
        },
      ],
    },
  },
];

export function compareModeLabel(mode: SceneCompareMode): string {
  if (mode === "reality") return "Sans l'idée";
  if (mode === "optimized") return "Avec Madina Twin";
  return "Comparatif";
}
