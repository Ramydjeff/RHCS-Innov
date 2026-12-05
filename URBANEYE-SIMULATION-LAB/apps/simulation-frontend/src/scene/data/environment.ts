import type { AssetStatus } from "../../assets/asset.types";

export interface SidewalkBlock {
  id: string;
  position: [number, number, number];
  dimensions: [number, number, number];
  rotationY?: number;
}

export interface ZoneArea {
  id: string;
  name: string;
  position: [number, number, number];
  dimensions: [number, number, number];
  zone: string;
  status: AssetStatus;
  area_m2: number;
}

export interface TreeData {
  id: string;
  name: string;
  position: [number, number, number];
  dimensions: [number, number, number];
  zone: string;
}

export interface InfrastructureItem {
  id: string;
  type: "street_light" | "waste_bin" | "camera";
  name: string;
  position: [number, number, number];
  dimensions: [number, number, number];
  rotationY?: number;
  zone: string;
  status: AssetStatus;
  modelSlot?: string;
  metadata?: Record<string, string | number>;
}

/**
 * Urban sidewalk & îlot pads shaped around the Bab Ezzouar diagonal & local roads
 * so no sidewalk slab covers any asphalt carriageway.
 */
export const sidewalkBlocks: SidewalkBlock[] = [
  // Cité Rabia Nord-Est
  { id: "SW-RABIA-N", position: [164, 0, -206], dimensions: [88, 0.14, 96] },
  { id: "SW-RABIA-S", position: [168, 0, -132], dimensions: [76, 0.14, 54] },
  { id: "SW-RABIA-E", position: [246, 0, -165], dimensions: [42, 0.14, 120] },
  // Avenue 8 Mai flanking aprons
  { id: "SW-8MAI-NE1", position: [68, 0, -186], dimensions: [36, 0.14, 118], rotationY: 0.574 },
  { id: "SW-8MAI-NE2", position: [162, 0, -40], dimensions: [36, 0.14, 126], rotationY: 0.574 },
  { id: "SW-8MAI-SW1", position: [34, 0, -172], dimensions: [34, 0.14, 118], rotationY: 0.574 },
  { id: "SW-8MAI-SW2", position: [126, 0, -26], dimensions: [34, 0.14, 122], rotationY: 0.574 },
  // Complexe Scolaire & Château d'eau
  { id: "SW-ECOLE", position: [44, 0, 12], dimensions: [84, 0.14, 68] },
  // Pôle SEAAL & Stade Sud-Est
  { id: "SW-SEAAL", position: [188, 0, 108], dimensions: [96, 0.14, 68] },
  { id: "SW-STADE", position: [106, 0, 192], dimensions: [88, 0.14, 54] },
  // Cité 8 Mai Centre & Sud
  { id: "SW-CENTRE-N", position: [-62, 0, -158], dimensions: [74, 0.14, 96] },
  { id: "SW-CENTRE-M", position: [-62, 0, -24], dimensions: [74, 0.14, 112] },
  { id: "SW-CENTRE-S", position: [-62, 0, 112], dimensions: [72, 0.14, 86] },
  { id: "SW-SUD-E", position: [42, 0, 106], dimensions: [82, 0.14, 72] },
  // Quartier Ouest & Tramway
  { id: "SW-OUEST", position: [-152, 0, -18], dimensions: [54, 0.14, 116] },
  { id: "SW-TRAM-NW", position: [-186, 0, -162], dimensions: [52, 0.14, 120], rotationY: 2.44 },
  // Campus USTHB (Sud-Ouest)
  { id: "SW-USTHB", position: [-154, 0, 178], dimensions: [68, 0.14, 178], rotationY: 0.834 },
];

export const greenSpaces: ZoneArea[] = [
  {
    id: "GREEN-0001",
    name: "Terrain Sportif Proximité Ouest (Stade)",
    position: [86, 0, 184],
    dimensions: [28, 0.18, 40],
    zone: "Stade Proximité / SEAAL",
    status: "operational",
    area_m2: 1120,
  },
  {
    id: "GREEN-0002",
    name: "Terrain Sportif Proximité Est (Stade)",
    position: [120, 0, 184],
    dimensions: [28, 0.18, 40],
    zone: "Stade Proximité / SEAAL",
    status: "operational",
    area_m2: 1120,
  },
  {
    id: "GREEN-0003",
    name: "Jardin Intérieur Cité Rabia Nord",
    position: [162, 0, -214],
    dimensions: [30, 0.18, 42],
    zone: "Cité Rabia Nord-Est",
    status: "operational",
    area_m2: 1260,
  },
  {
    id: "GREEN-0004",
    name: "Square Château d'Eau & École",
    position: [45, 0, -24],
    dimensions: [30, 0.18, 22],
    zone: "Complexe Scolaire Central",
    status: "operational",
    area_m2: 660,
  },
  {
    id: "GREEN-0005",
    name: "Îlot Vert Cité 8 Mai Centre",
    position: [-66, 0, -22],
    dimensions: [24, 0.18, 24],
    zone: "Cité 8 Mai Centre",
    status: "operational",
    area_m2: 576,
  },
  {
    id: "GREEN-0006",
    name: "Square Résidences Sud",
    position: [-74, 0, 126],
    dimensions: [28, 0.18, 30],
    zone: "Cité 8 Mai Sud",
    status: "operational",
    area_m2: 840,
  },
  {
    id: "GREEN-0007",
    name: "Pelouse Campus USTHB",
    position: [-194, 0, 194],
    dimensions: [36, 0.18, 34],
    zone: "Campus Universitaire USTHB",
    status: "operational",
    area_m2: 1224,
  },
  {
    id: "GREEN-0008",
    name: "Jardin Pôle Nord APC",
    position: [-78, 0, -172],
    dimensions: [34, 0.18, 28],
    zone: "Pôle Nord Cité",
    status: "operational",
    area_m2: 952,
  },
];

export const pedestrianZones: ZoneArea[] = [
  {
    id: "PED-0001",
    name: "Esplanade SEAAL Bab Ezzouar",
    position: [168, 0, 134],
    dimensions: [36, 0.16, 22],
    zone: "Pôle SEAAL Sud-Est",
    status: "operational",
    area_m2: 792,
  },
  {
    id: "PED-0002",
    name: "Parvis Groupe Scolaire 8 Mai",
    position: [44, 0, 41],
    dimensions: [46, 0.16, 12],
    zone: "Complexe Scolaire Central",
    status: "operational",
    area_m2: 552,
  },
  {
    id: "PED-0003",
    name: "Placette Cité 8 Mai Centre",
    position: [-38, 0, 32],
    dimensions: [22, 0.16, 20],
    zone: "Cité 8 Mai Centre",
    status: "operational",
    area_m2: 440,
  },
  {
    id: "PED-0004",
    name: "Parvis APC & Bibliothèque",
    position: [-78, 0, -110],
    dimensions: [30, 0.16, 14],
    zone: "Pôle Nord Cité",
    status: "operational",
    area_m2: 420,
  },
  {
    id: "PED-0005",
    name: "Esplanade Campus USTHB",
    position: [-174, 0, 152],
    dimensions: [30, 0.16, 26],
    zone: "Campus Universitaire USTHB",
    status: "operational",
    area_m2: 780,
  },
  {
    id: "PED-0006",
    name: "Cour Piétonne Cité Rabia",
    position: [166, 0, -132],
    dimensions: [26, 0.16, 30],
    zone: "Cité Rabia Nord-Est",
    status: "operational",
    area_m2: 780,
  },
];

export const trees: TreeData[] = [
  // Avenue du 8 Mai 1945 alignment (NW -> SE)
  { id: "TREE-0001", name: "Alignement 8 Mai 01", position: [20, 0, -245], dimensions: [4.0, 8.2, 4.0], zone: "Avenue du 8 Mai 1945" },
  { id: "TREE-0002", name: "Alignement 8 Mai 02", position: [55, 0, -190], dimensions: [4.2, 8.6, 4.2], zone: "Avenue du 8 Mai 1945" },
  { id: "TREE-0003", name: "Alignement 8 Mai 03", position: [90, 0, -136], dimensions: [4.0, 8.4, 4.0], zone: "Avenue du 8 Mai 1945" },
  { id: "TREE-0004", name: "Alignement 8 Mai 04", position: [128, 0, -78], dimensions: [4.2, 8.8, 4.2], zone: "Avenue du 8 Mai 1945" },
  { id: "TREE-0005", name: "Alignement 8 Mai 05", position: [164, 0, -22], dimensions: [4.0, 8.4, 4.0], zone: "Avenue du 8 Mai 1945" },
  { id: "TREE-0006", name: "Alignement 8 Mai 06", position: [195, 0, 26], dimensions: [4.2, 8.6, 4.2], zone: "Avenue du 8 Mai 1945" },
  { id: "TREE-0007", name: "Alignement 8 Mai 07", position: [228, 0, 76], dimensions: [4.0, 8.2, 4.0], zone: "Avenue du 8 Mai 1945" },
  // Cité Rabia courtyards
  { id: "TREE-0008", name: "Arbre Cité Rabia 08", position: [162, 0, -225], dimensions: [4.6, 9.2, 4.6], zone: "Cité Rabia Nord-Est" },
  { id: "TREE-0009", name: "Arbre Cité Rabia 09", position: [162, 0, -198], dimensions: [4.5, 9.0, 4.5], zone: "Cité Rabia Nord-Est" },
  { id: "TREE-0010", name: "Arbre Cité Rabia 10", position: [166, 0, -124], dimensions: [4.6, 9.4, 4.6], zone: "Cité Rabia Nord-Est" },
  // Complexe Scolaire & Château d'eau
  { id: "TREE-0011", name: "Arbre Square École 11", position: [36, 0, -24], dimensions: [4.4, 8.8, 4.4], zone: "Complexe Scolaire Central" },
  { id: "TREE-0012", name: "Arbre Square École 12", position: [54, 0, -24], dimensions: [4.4, 8.8, 4.4], zone: "Complexe Scolaire Central" },
  // SEAAL & Stade Proximité
  { id: "TREE-0013", name: "Arbre Esplanade SEAAL 13", position: [152, 0, 134], dimensions: [4.2, 8.4, 4.2], zone: "Pôle SEAAL Sud-Est" },
  { id: "TREE-0014", name: "Arbre Esplanade SEAAL 14", position: [184, 0, 140], dimensions: [4.2, 8.4, 4.2], zone: "Pôle SEAAL Sud-Est" },
  { id: "TREE-0015", name: "Arbre Stade Proximité 15", position: [68, 0, 184], dimensions: [4.5, 9.0, 4.5], zone: "Stade Proximité" },
  { id: "TREE-0016", name: "Arbre Stade Proximité 16", position: [138, 0, 184], dimensions: [4.5, 9.0, 4.5], zone: "Stade Proximité" },
  // Cité 8 Mai Centre
  { id: "TREE-0017", name: "Arbre Cité 8 Mai 17", position: [-66, 0, -22], dimensions: [4.6, 9.2, 4.6], zone: "Cité 8 Mai Centre" },
  { id: "TREE-0018", name: "Arbre Cité 8 Mai 18", position: [-78, 0, -4], dimensions: [4.0, 8.0, 4.0], zone: "Cité 8 Mai Centre" },
  { id: "TREE-0019", name: "Arbre Cité 8 Mai 19", position: [-40, 0, 24], dimensions: [4.0, 8.0, 4.0], zone: "Cité 8 Mai Centre" },
  { id: "TREE-0020", name: "Arbre Cité Sud 20", position: [-74, 0, 126], dimensions: [4.6, 9.2, 4.6], zone: "Cité 8 Mai Sud" },
  { id: "TREE-0021", name: "Arbre Cité Sud 21", position: [62, 0, 114], dimensions: [4.2, 8.4, 4.2], zone: "Cité 8 Mai Sud-Est" },
  // Boulevard USTHB & Campus
  { id: "TREE-0022", name: "Arbre Bd USTHB 22", position: [-220, 0, 52], dimensions: [4.0, 8.2, 4.0], zone: "Boulevard USTHB" },
  { id: "TREE-0023", name: "Arbre Bd USTHB 23", position: [-155, 0, 110], dimensions: [4.0, 8.2, 4.0], zone: "Boulevard USTHB" },
  { id: "TREE-0024", name: "Arbre Bd USTHB 24", position: [-90, 0, 170], dimensions: [4.0, 8.2, 4.0], zone: "Boulevard USTHB" },
  { id: "TREE-0025", name: "Arbre Campus USTHB 25", position: [-194, 0, 194], dimensions: [4.8, 9.6, 4.8], zone: "Campus Universitaire USTHB" },
  { id: "TREE-0026", name: "Arbre Campus USTHB 26", position: [-176, 0, 210], dimensions: [4.6, 9.0, 4.6], zone: "Campus Universitaire USTHB" },
  // Pôle Nord & Tramway
  { id: "TREE-0027", name: "Arbre Pôle Nord 27", position: [-78, 0, -172], dimensions: [4.6, 9.2, 4.6], zone: "Pôle Nord Cité" },
  { id: "TREE-0028", name: "Arbre Tramway NW 28", position: [-182, 0, -124], dimensions: [4.2, 8.4, 4.2], zone: "Corridor Tramway" },
];

export const infrastructureItems: InfrastructureItem[] = [
  // Street Lights (20 along the Bab Ezzouar diagonals & streets)
  {
    id: "LAMP-0018",
    type: "street_light",
    name: "Candélabre Carrefour Central 18",
    position: [-23, 0, 47],
    dimensions: [0.6, 7.8, 0.6],
    zone: "Carrefour Central Cité 8 Mai",
    status: "warning",
    modelSlot: "infrastructure/street_light_01.glb",
    metadata: { power_w: 120, fault: "Baisse luminosité relevée" },
  },
  { id: "LAMP-0001", type: "street_light", name: "Candélabre 8 Mai 01", position: [34, 0, -225], dimensions: [0.6, 7.8, 0.6], zone: "Avenue du 8 Mai 1945", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0002", type: "street_light", name: "Candélabre 8 Mai 02", position: [78, 0, -160], dimensions: [0.6, 7.8, 0.6], zone: "Avenue du 8 Mai 1945", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0003", type: "street_light", name: "Candélabre 8 Mai 03", position: [122, 0, -90], dimensions: [0.6, 7.8, 0.6], zone: "Avenue du 8 Mai 1945", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0004", type: "street_light", name: "Candélabre 8 Mai 04", position: [165, 0, -24], dimensions: [0.6, 7.8, 0.6], zone: "Avenue du 8 Mai 1945", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0005", type: "street_light", name: "Candélabre 8 Mai 05", position: [212, 0, 46], dimensions: [0.6, 7.8, 0.6], zone: "Avenue du 8 Mai / SEAAL", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0006", type: "street_light", name: "Candélabre 8 Mai 06", position: [252, 0, 112], dimensions: [0.6, 7.8, 0.6], zone: "Avenue du 8 Mai / SEAAL", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0007", type: "street_light", name: "Candélabre Rue Centrale 07", position: [38, 0, 48], dimensions: [0.6, 7.8, 0.6], zone: "Rue Centrale Cité 8 Mai", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0008", type: "street_light", name: "Candélabre Rue Centrale 08", position: [115, 0, 48], dimensions: [0.6, 7.8, 0.6], zone: "Rue Centrale Cité 8 Mai", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  {
    id: "LAMP-0009",
    type: "street_light",
    name: "Candélabre Rue Médiane 09",
    position: [-22, 0, 92],
    dimensions: [0.6, 7.8, 0.6],
    zone: "Rue Médiane Cité Sud",
    status: "critical",
    modelSlot: "infrastructure/street_light_01.glb",
    metadata: { power_w: 0, fault: "Panne alimentation relevée sur terrain" },
  },
  { id: "LAMP-0010", type: "street_light", name: "Candélabre Rue Médiane 10", position: [-22, 0, -45], dimensions: [0.6, 7.8, 0.6], zone: "Rue Médiane Cité", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0011", type: "street_light", name: "Candélabre Bd USTHB 11", position: [-210, 0, 32], dimensions: [0.6, 7.8, 0.6], zone: "Boulevard USTHB", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0012", type: "street_light", name: "Candélabre Bd USTHB 12", position: [-140, 0, 95], dimensions: [0.6, 7.8, 0.6], zone: "Boulevard USTHB", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0013", type: "street_light", name: "Candélabre Bd USTHB 13", position: [-72, 0, 158], dimensions: [0.6, 7.8, 0.6], zone: "Boulevard USTHB", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0014", type: "street_light", name: "Candélabre Rue SEAAL 14", position: [92, 0, 148], dimensions: [0.6, 7.8, 0.6], zone: "Rue SEAAL / Stade", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0015", type: "street_light", name: "Candélabre Rue SEAAL 15", position: [188, 0, 148], dimensions: [0.6, 7.8, 0.6], zone: "Pôle SEAAL Sud-Est", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0016", type: "street_light", name: "Candélabre Rabia Est 16", position: [208, 0, -155], dimensions: [0.6, 7.8, 0.6], zone: "Avenue Cité Rabia Est", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0017", type: "street_light", name: "Candélabre Rue Nord 17", position: [45, 0, -102], dimensions: [0.6, 7.8, 0.6], zone: "Rue Nord des Résidences", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0019", type: "street_light", name: "Candélabre Tramway NW 19", position: [-158, 0, -120], dimensions: [0.6, 7.8, 0.6], zone: "Avenue Tramway NW", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },
  { id: "LAMP-0020", type: "street_light", name: "Candélabre Rue Ouest 20", position: [-122, 0, -12], dimensions: [0.6, 7.8, 0.6], zone: "Rue des Résidences Ouest", status: "operational", modelSlot: "infrastructure/street_light_01.glb" },

  // Waste Bins (10)
  { id: "BIN-0012", type: "waste_bin", name: "Point Collecte Carrefour Central 12", position: [-24, 0, 44], dimensions: [1.1, 1.5, 1.1], zone: "Carrefour Central", status: "operational", modelSlot: "infrastructure/waste_bin_01.glb", metadata: { fill_pct: 42 } },
  { id: "BIN-0013", type: "waste_bin", name: "Point Collecte Avenue 8 Mai 13", position: [132, 0, -45], dimensions: [1.1, 1.5, 1.1], zone: "Avenue du 8 Mai 1945", status: "warning", modelSlot: "infrastructure/waste_bin_01.glb", metadata: { fill_pct: 78 } },
  { id: "BIN-0014", type: "waste_bin", name: "Point Collecte APC / Biblio 14", position: [-62, 0, -104], dimensions: [1.1, 1.5, 1.1], zone: "Pôle Nord APC", status: "operational", modelSlot: "infrastructure/waste_bin_01.glb", metadata: { fill_pct: 25 } },
  { id: "BIN-0015", type: "waste_bin", name: "Point Collecte SEAAL 15", position: [152, 0, 146], dimensions: [1.1, 1.5, 1.1], zone: "Esplanade SEAAL", status: "critical", modelSlot: "infrastructure/waste_bin_01.glb", metadata: { fill_pct: 96, alert: "Saturation relevée sur terrain" } },
  { id: "BIN-0016", type: "waste_bin", name: "Point Collecte Cité Rabia 16", position: [162, 0, -148], dimensions: [1.1, 1.5, 1.1], zone: "Cité Rabia Nord-Est", status: "operational", modelSlot: "infrastructure/waste_bin_01.glb", metadata: { fill_pct: 34 } },
  { id: "BIN-0017", type: "waste_bin", name: "Point Collecte École 8 Mai 17", position: [22, 0, 44], dimensions: [1.1, 1.5, 1.1], zone: "Complexe Scolaire", status: "operational", modelSlot: "infrastructure/waste_bin_01.glb", metadata: { fill_pct: 51 } },
  { id: "BIN-0018", type: "waste_bin", name: "Point Collecte Stade 18", position: [86, 0, 148], dimensions: [1.1, 1.5, 1.1], zone: "Stade Proximité", status: "operational", modelSlot: "infrastructure/waste_bin_01.glb", metadata: { fill_pct: 19 } },
  { id: "BIN-0019", type: "waste_bin", name: "Point Collecte Campus USTHB 19", position: [-168, 0, 138], dimensions: [1.1, 1.5, 1.1], zone: "Campus USTHB", status: "operational", modelSlot: "infrastructure/waste_bin_01.glb", metadata: { fill_pct: 28 } },
  { id: "BIN-0020", type: "waste_bin", name: "Point Collecte Tramway NW 20", position: [-176, 0, -104], dimensions: [1.1, 1.5, 1.1], zone: "Station Tramway", status: "operational", modelSlot: "infrastructure/waste_bin_01.glb", metadata: { fill_pct: 61 } },
  { id: "BIN-0021", type: "waste_bin", name: "Point Collecte Cité Ouest 21", position: [-108, 0, -206], dimensions: [1.1, 1.5, 1.1], zone: "Couronne Nord-Ouest", status: "operational", modelSlot: "infrastructure/waste_bin_01.glb", metadata: { fill_pct: 31 } },

  // Fixed Municipal Equipment / Observation Posts (8)
  { id: "CAM-0001", type: "camera", name: "Poste Technique Carrefour 8 Mai 01", position: [195, 0, 45], dimensions: [0.8, 8.8, 0.8], zone: "Carrefour SEAAL / 8 Mai", status: "operational", metadata: { fov_deg: 90, role: "Équipement télémétrie" } },
  { id: "CAM-0002", type: "camera", name: "Poste Technique Château d'Eau 02", position: [-6, 0, -86], dimensions: [0.8, 8.8, 0.8], zone: "Carrefour Château d'Eau", status: "operational", metadata: { fov_deg: 110, role: "Équipement réseau eau" } },
  { id: "CAM-0003", type: "camera", name: "Poste Technique USTHB 03", position: [-186, 0, 48], dimensions: [0.8, 8.8, 0.8], rotationY: Math.PI, zone: "Carrefour Bd USTHB", status: "operational", metadata: { fov_deg: 95, role: "Équipement campus" } },
  { id: "CAM-0004", type: "camera", name: "Poste Technique SEAAL 04", position: [258, 0, 146], dimensions: [0.8, 8.8, 0.8], rotationY: -Math.PI / 4, zone: "Entrée SEAAL", status: "operational", metadata: { fov_deg: 100, role: "Équipement SEEAL" } },
  { id: "CAM-0005", type: "camera", name: "Poste Technique Tramway 05", position: [-176, 0, -86], dimensions: [0.8, 8.8, 0.8], zone: "Station Tramway Ouest", status: "operational", metadata: { fov_deg: 95, role: "Équipement tramway" } },
  { id: "CAM-0006", type: "camera", name: "Poste Technique Central 06", position: [-6, 0, 64], dimensions: [0.8, 8.8, 0.8], rotationY: Math.PI, zone: "Rond-Point Central", status: "operational", metadata: { fov_deg: 95, role: "Équipement voirie" } },
  { id: "CAM-0007", type: "camera", name: "Poste Technique Rabia 07", position: [206, 0, -86], dimensions: [0.8, 8.8, 0.8], zone: "Cité Rabia Est", status: "operational", metadata: { fov_deg: 105, role: "Équipement quartier" } },
  { id: "CAM-0008", type: "camera", name: "Poste Technique Stade 08", position: [76, 0, 146], dimensions: [0.8, 8.8, 0.8], rotationY: -Math.PI / 2, zone: "Stade Proximité", status: "operational", metadata: { fov_deg: 105, role: "Équipement sportif" } },
];
