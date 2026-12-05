export type AssetType =
  | "building"
  | "street_light"
  | "waste_bin"
  | "tree"
  | "road_segment"
  | "intersection"
  | "green_space"
  | "pedestrian_zone"
  | "camera";

export type AssetStatus = "operational" | "warning" | "critical";

export type DataOrigin = "simulated" | "assumption" | "real";

export type CityLayerKey =
  | "boundaries"
  | "roads"
  | "buildings"
  | "street_lights"
  | "waste_bins"
  | "equipment"
  | "problems";

export type BuildingStyle =
  | "residential_terrace"
  | "office_tower"
  | "civic_campus"
  | "utility_hub";

export interface UrbanAsset {
  asset_id: string;
  uid?: string;
  asset_type: AssetType;
  name: string;
  /** Metric world coordinates [x, y, z] in meters */
  position: [number, number, number];
  /** Metric dimensions [width, height, depth] in meters */
  dimensions: [number, number, number];
  rotationY?: number;
  status: AssetStatus;
  zone: string;
  /** Architectural archetype for procedural buildings */
  arch_style?: BuildingStyle;
  /** Distinguishes simulated demonstration data from assumptions or real observations */
  data_origin: DataOrigin;
  /** Future Blender .glb asset target under public/models/ */
  model_slot?: string;
  metadata?: Record<string, string | number>;
}
