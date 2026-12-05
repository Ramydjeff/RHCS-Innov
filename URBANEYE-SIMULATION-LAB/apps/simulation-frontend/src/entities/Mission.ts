import type { IncidentPriority } from "./Incident";

export type MissionStatus = "planned" | "in_progress" | "completed";

export interface Mission {
  id: string;
  incident_id: string;
  asset_id: string;
  team_name: string;
  action_plan: string;
  priority: IncidentPriority;
  status: MissionStatus;
  created_at: string;
  completed_at: string | null;
}
