import type { AssetStatus, AssetType, BuildingStyle, DataOrigin } from "../assets/asset.types";

export interface AssetHistoryEntry {
  id: string;
  date: string;
  action: string;
  detail: string;
  actor: string;
}

export interface AssetTelemetry {
  metricLabel: string;
  metricValue: string;
  energyPct?: number;
}

export interface GeoCoordinates {
  lat: number;
  lng: number;
  altitudeM: number;
}

export interface AdministrativeHierarchy {
  commune: string;
  daira: string;
  wilaya: string;
  sector: string;
}

export interface Asset {
  asset_id: string;
  uid: string;
  asset_type: AssetType;
  name: string;
  categoryLabel: string;
  position: [number, number, number];
  dimensions: [number, number, number];
  rotationY?: number;
  status: AssetStatus;
  zone: string;
  geo: GeoCoordinates;
  administrative: AdministrativeHierarchy;
  footprint_m2: number;
  floors?: number | null;
  data_source: string;
  arch_style?: BuildingStyle;
  data_origin: DataOrigin;
  model_slot?: string;
  telemetry: AssetTelemetry;
  last_inspection: string;
  observed_radius_m?: number;
  observed_zone_desc?: string;
  metadata?: Record<string, string | number>;
  history: AssetHistoryEntry[];
}
