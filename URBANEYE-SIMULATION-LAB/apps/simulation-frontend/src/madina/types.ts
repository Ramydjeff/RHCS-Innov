export type UiLang = "fr" | "ar" | "en";
export type SceneCompareMode = "reality" | "split" | "optimized";

export type ProblemType =
  | "pothole"
  | "broken_sidewalk"
  | "missing_green_buffer"
  | "badly_placed_bin"
  | "litter"
  | "broken_streetlight"
  | "overflowing_bin"
  | "missing_school_crosswalk"
  | "chaotic_speedbumps";

export interface ProblemEvidencePhoto {
  url: string;
  caption: string;
}

export interface ProblemAiReport {
  validated: boolean;
  confidence: number;
  perimeterCheck: string;
  detectedCategories: string[];
  summary: string;
  model: string;
  validatedAt: string;
}

export interface UrbanProblem {
  id: string;
  uid?: string;
  type: ProblemType;
  title: string;
  position: [number, number, number];
  dimensions: [number, number, number];
  severity: number;
  accessibilityWeight: number;
  estimatedCostDzd: number;
  photoId: string;
  zone: string;
  roadId?: string;
  relocateTo?: [number, number, number];
  fix: string;
  lat?: number;
  lng?: number;
  verificationStatus?: "verified";
  verifiedBy?: string;
  verifiedAt?: string;
  sourceType?: string;
  resolved?: boolean;
  evidencePhotos?: ProblemEvidencePhoto[];
  aiReport?: ProblemAiReport;
}

export interface CvDetection {
  id: string;
  type: string;
  problemId: string;
  x: number;
  z: number;
  confidence: number;
  severity: "warning" | "critical";
  photoId: string;
  anonymized: boolean;
  modelTag: string;
  caption: string;
}

export interface BusinessEntity {
  id: string;
  name: string;
  buildingId: string;
  sector: string;
  employees: number;
  hourlyFlow: number[];
  parkingOccupancyPct: number;
  wasteKgPerDay: number;
  recyclingRatePct: number;
  transitAccess: string[];
  esgScore: number;
  dataOrigin: "mock";
}

export interface SimulatedSensor {
  id: string;
  type: "camera" | "traffic_counter" | "bin_fill" | "air_quality" | "noise";
  name: string;
  position: [number, number, number];
  valueLabel: string;
  status: "operational" | "warning" | "critical";
  fovDeg: number;
  dataOrigin: "simulated";
}

export type CitizenReportStatus =
  | "Reçu"
  | "En vérification"
  | "Validé"
  | "Affecté"
  | "Intervention planifiée"
  | "En cours"
  | "Résolu"
  | "Rejeté"
  | "Detected"
  | "Planned"
  | "Repaired"
  | "Confirmed by neighbors";

export type VisionUrbainRole =
  | "super_admin"
  | "municipality_admin"
  | "department_manager"
  | "field_operator"
  | "citizen"
  | "building_manager";

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  targetId?: string;
  timestamp: string;
  read: boolean;
  kind: "citizen" | "ops" | "ai" | "environment";
}

export type MunicipalServiceName =
  | "À affecter"
  | "Service Voirie APC"
  | "Régie Propreté Netcom"
  | "ERMA Éclairage"
  | "SEAAL / Réseaux"
  | "Service Espaces Verts";

export interface CitizenVoiceNote {
  durationSec: number;
  transcript: string;
  lang: UiLang | "darija";
  audioUrl?: string;
  moderationStatus: "VERIFIED_VALID" | "FLAGGED_REVIEW" | "DUPLICATE_MERGED";
  matchedKeywords: string[];
}

export interface CitizenReport {
  id: string;
  title: string;
  detectedType: ProblemType;
  zone: string;
  coordinates: [number, number];
  lat?: number;
  lng?: number;
  status: CitizenReportStatus;
  assignedService?: MunicipalServiceName;
  humanValidated?: boolean;
  humanNote?: string;
  followersCount?: number;
  photoPreviewUrl?: string;
  createdAt: string;
  anonymized: boolean;
  hasPhoto?: boolean;
  gpsAccuracyM?: number;
  voiceNote?: CitizenVoiceNote;
  aiConfidence?: number;
  aiVerificationNote?: string;
}
