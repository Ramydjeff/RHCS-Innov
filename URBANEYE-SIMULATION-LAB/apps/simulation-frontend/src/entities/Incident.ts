import type { AssetStatus } from "../assets/asset.types";

export type IncidentStage =
  | "incident_generated"
  | "observation"
  | "identification"
  | "analysis_priority"
  | "mission_creation"
  | "intervention"
  | "resolution";

export type IncidentPriority = "P1 - Critique" | "P2 - Élevée" | "P3 - Normale";

export interface Incident {
  id: string;
  asset_id: string;
  title: string;
  description: string;
  severity: Exclude<AssetStatus, "operational">;
  priority: IncidentPriority;
  stage: IncidentStage;
  observation_id: string;
  mission_id: string | null;
  created_at: string;
  resolved_at: string | null;
}

export const INCIDENT_STAGES: { key: IncidentStage; label: string }[] = [
  { key: "incident_generated", label: "Incident Generated" },
  { key: "observation", label: "Observation" },
  { key: "identification", label: "Identification" },
  { key: "analysis_priority", label: "Analysis & Priority" },
  { key: "mission_creation", label: "Mission Creation" },
  { key: "intervention", label: "Intervention" },
  { key: "resolution", label: "Resolution" },
];
