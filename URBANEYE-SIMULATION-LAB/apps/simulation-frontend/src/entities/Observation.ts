export type ObservationSource = "camera" | "sensor" | "operator" | "citizen";

export interface Observation {
  id: string;
  asset_id: string;
  source_type: ObservationSource;
  source_ref: string;
  summary: string;
  timestamp: string;
}
