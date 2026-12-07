import { create } from "zustand";
import type { AssetStatus, CityLayerKey } from "../assets/asset.types";
import { AssetManager } from "../core/AssetManager";
import { createInitialAssets } from "../core/AssetRegistry";
import { eventManager, type DomainEvent } from "../core/EventManager";
import type { Asset } from "../entities/Asset";
import type { Incident } from "../entities/Incident";
import type { Mission } from "../entities/Mission";
import type { Observation, ObservationSource } from "../entities/Observation";
import type { MobilityAgent } from "../mobility/agents/AgentTypes";
import type { MobilitySimEvent } from "../mobility/agents/AgentBehavior";
import type { ConflictEvent } from "../mobility/conflicts/ConflictDetection";
import {
  forecastUrbanConditions,
  type TelemetrySample,
  type UrbanPrediction,
} from "../intelligence/PredictionEngine";
import {
  generateUrbanRecommendations,
  type RecommendationStatus,
  type UrbanRecommendation,
} from "../intelligence/DecisionEngine";
import {
  computeMobilityKPIs,
  createMobilityWorld,
  runBaselineVsScenarioComparison,
  stepSimulationTick,
  type ComparisonReport,
} from "../mobility/SimulationEngine";
import { AssetSystem } from "../systems/AssetSystem";
import {
  createSeedIncidents,
  IncidentSystem,
} from "../systems/IncidentSystem";
import type { IntersectionSignal } from "../world/IntersectionSystem";
import {
  DEFAULT_BALANCED_SCENARIO,
  STRATEGY_PRESETS,
  type MobilityScenarioConfig,
  type UrbanStrategy,
} from "../world/MobilityInfrastructure";
import { createParkingZones, type ParkingZone } from "../world/ParkingInfrastructure";
import businessesData from "../data/businesses.json";
import detectionsData from "../data/detections.json";
import problemsData from "../data/problems.json";
import sensorsData from "../data/sensors.json";
import type {
  BusinessEntity,
  CitizenReport,
  CitizenReportStatus,
  CvDetection,
  MunicipalServiceName,
  ProblemType,
  SceneCompareMode,
  SimulatedSensor,
  SystemNotification,
  UiLang,
  UrbanProblem,
  VisionUrbainRole,
} from "../madina/types";
import {
  createRoadNetwork,
  setRoadClosureConsistent,
  type RoadEdge,
  type RoadNode,
} from "../mobility/road-network";
import {
  enrichVerifiedProblem,
  localToLatLng,
  toPersistentUid,
  verifyBabEzzouarGps,
  type AdministrativeLevel,
  type GpsAiVerificationResult,
} from "../geospatial/GeoReference";
import {
  FIELD_SURVEY_BATCHES,
  type FieldUpdateRecord,
} from "../geospatial/fieldUpdates";
import { VISION_URBAIN_MINI_PROJECTS } from "../madina/visionUrbainScenes";

export type CameraPreset = "perspective" | "aerial" | "street" | "usthb";
export type RenderMode = "solid" | "blueprint";
export type SidePanelTab =
  | "madina"
  | "citizen"
  | "impact"
  | "maps"
  | "layers"
  | "updates"
  | "registry"
  | "detections"
  | "business"
  | "mobility"
  | "incidents";

const initialAssets = createInitialAssets();
const seedData = createSeedIncidents(initialAssets);
const initialWorld = createMobilityWorld(DEFAULT_BALANCED_SCENARIO);
const initialVerifiedProblems: UrbanProblem[] = (problemsData as UrbanProblem[]).map(
  enrichVerifiedProblem
);

interface UrbanStoreState {
  // Digital Twin Asset Intelligence
  assets: Asset[];
  incidents: Incident[];
  observations: Observation[];
  missions: Mission[];
  events: DomainEvent[];
  selectedAssetId: string | null;
  selectedProblemId: string | null;

  // Brique 1: Administrative Perimeter & Progressive Field Updates
  activeAdminScope: AdministrativeLevel;
  appliedBatchIds: string[];
  fieldUpdates: FieldUpdateRecord[];
  mapsDirectOpen: boolean;
  activeGpsTarget: {
    lat: number;
    lng: number;
    x: number;
    z: number;
    label?: string;
    in3dSector: boolean;
  } | null;
  gpsVerificationStatus: GpsAiVerificationResult | null;

  // Mobility Simulation State (kept for compatibility, not rendered as cars/crowds)
  scenarioConfig: MobilityScenarioConfig;
  nodes: Record<string, RoadNode>;
  edges: RoadEdge[];
  signals: IntersectionSignal[];
  parkingZones: ParkingZone[];
  agents: MobilityAgent[];
  conflicts: ConflictEvent[];
  telemetryHistory: TelemetrySample[];
  predictions: UrbanPrediction[];
  recommendations: UrbanRecommendation[];
  recommendationStatuses: Record<string, RecommendationStatus>;
  whatIfPreview: ComparisonReport | null;
  mobilityEvents: MobilitySimEvent[];
  selectedAgentId: string | null;
  selectedParkingId: string | null;
  selectedSignalId: string | null;
  simRunning: boolean;
  simSpeed: 1 | 2 | 5;
  simTimeS: number;
  conflictEvents: number;
  throughputArrivals: number;
  comparisonReport: ComparisonReport | null;

  // Madina Twin Compare, Verified Problems & Demo
  uiLang: UiLang;
  sceneCompareMode: SceneCompareMode;
  splitRatio: number;
  isAnimatingCompare: boolean;
  problems: UrbanProblem[];
  detections: CvDetection[];
  businesses: BusinessEntity[];
  sensors: SimulatedSensor[];
  citizenReports: CitizenReport[];
  selectedDetectionId: string | null;
  focusedProblemId: string | null;
  showDetectionsLayer: boolean;
  showSensorsLayer: boolean;
  showAiBinsLayer: boolean;
  showEnvAuditLayer: boolean;
  activeUserRole: VisionUrbainRole;
  notifications: SystemNotification[];
  visionUrbainOpen: boolean;
  aiPageOpen: boolean;
  aiFocusedReportId: string | null;
  mobileAppOpen: boolean;
  mobileDockLayout: "docked" | "centered";
  citizenSubTab: "mobile" | "admin" | "citizen" | "notifications";
  activeMiniProjectId: string | null;
  iotAlertDispatched: Record<string, boolean>;
  demoActive: boolean;
  demoStep: number;
  demoCameraTarget: {
    position: [number, number, number];
    target: [number, number, number];
  } | null;

  // Viewport & UI
  cameraPreset: CameraPreset;
  renderMode: RenderMode;
  showTelemetryTags: boolean;
  activeTab: SidePanelTab;
  layers: Record<CityLayerKey, boolean>;
  filterType: CityLayerKey | "all";

  // Selection & Camera actions
  selectAsset: (assetId: string | null) => void;
  selectProblem: (problemId: string | null, flyTo?: boolean) => void;
  focusCameraOn: (position: [number, number, number], offset?: [number, number, number]) => void;
  selectAgent: (agentId: string | null) => void;
  selectParking: (parkingId: string | null) => void;
  selectSignal: (signalId: string | null) => void;

  // Viewport actions
  setCameraPreset: (preset: CameraPreset) => void;
  setRenderMode: (mode: RenderMode) => void;
  toggleTelemetryTags: () => void;
  setActiveTab: (tab: SidePanelTab) => void;
  toggleLayer: (layer: CityLayerKey) => void;
  setFilterType: (filter: CityLayerKey | "all") => void;

  // Brique 1 actions
  setActiveAdminScope: (scope: AdministrativeLevel) => void;
  setMapsDirectOpen: (open: boolean) => void;
  goToGpsDirect: (lat: number, lng: number, label?: string) => GpsAiVerificationResult;
  clearGpsStatus: () => void;
  toggleProblemResolved: (problemId: string) => void;
  applyFieldSurveyBatch: (batchId: string) => void;
  submitFieldProblem: (input: {
    title: string;
    type: ProblemType;
    zone: string;
    x: number;
    z: number;
    fix: string;
    sourceType: string;
    verifiedBy: string;
    severity?: number;
  }) => void;
  updateBuildingFloors: (assetId: string, floors: number, source: string) => void;

  // Asset & Incident actions
  setAssetStatus: (assetId: string, status: AssetStatus) => void;
  generateIncident: (params: {
    assetId: string;
    severity: Exclude<AssetStatus, "operational">;
    sourceType?: ObservationSource;
    customTitle?: string;
  }) => void;
  advanceIncident: (incidentId: string) => void;
  resolveIncident: (incidentId: string) => void;

  // Mobility Simulation & What-if actions
  setSimRunning: (running: boolean) => void;
  setSimSpeed: (speed: 1 | 2 | 5) => void;
  stepMobility: () => void;
  resetMobility: () => void;
  applyStrategy: (strategy: UrbanStrategy) => void;
  updateScenarioConfig: (patch: Partial<MobilityScenarioConfig>) => void;
  toggleRoadClosure: (roadId: string) => void;
  toggleRoadBikeLane: (roadId: string) => void;
  addParkingBonus: (parkingId: string, extraSpaces: number) => void;
  runComparison: () => void;
  previewRecommendation: (recId: string) => void;
  acceptRecommendation: (recId: string) => void;
  rejectRecommendation: (recId: string) => void;

  // Madina Twin Actions
  setUiLang: (lang: UiLang) => void;
  setSceneCompareMode: (mode: SceneCompareMode) => void;
  setSplitRatio: (ratio: number) => void;
  setIsAnimatingCompare: (animating: boolean) => void;
  selectDetection: (detId: string | null) => void;
  setFocusedProblemId: (problemId: string | null) => void;
  toggleDetectionsLayer: () => void;
  toggleSensorsLayer: () => void;
  toggleAiBinsLayer: () => void;
  toggleEnvAuditLayer: () => void;
  setActiveUserRole: (role: VisionUrbainRole) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  confirmCitizenReport: (reportId: string) => void;
  addCitizenReport: (report: Omit<CitizenReport, "id" | "createdAt" | "status">) => void;
  advanceCitizenReport: (reportId: string, resolutionNote?: string) => void;
  validateCitizenReport: (
    reportId: string,
    service: MunicipalServiceName,
    overrideType?: ProblemType
  ) => void;
  rejectCitizenReport: (reportId: string, reason: string) => void;
  resolveCitizenReport: (reportId: string, resolutionNote?: string) => void;
  startDemo: () => void;
  stopDemo: () => void;
  setDemoStep: (step: number) => void;
  setDemoCameraTarget: (
    cam: { position: [number, number, number]; target: [number, number, number] } | null
  ) => void;
  setVisionUrbainOpen: (open: boolean) => void;
  setAiPageOpen: (open: boolean) => void;
  setAiFocusedReportId: (reportId: string | null) => void;
  setMobileAppOpen: (open: boolean) => void;
  setMobileDockLayout: (layout: "docked" | "centered") => void;
  setCitizenSubTab: (sub: "mobile" | "admin" | "citizen" | "notifications") => void;
  selectMiniProject: (
    sceneId: string | null,
    options?: { mode?: SceneCompareMode; closeDrawer?: boolean }
  ) => void;
  triggerIotAiAlert: (sceneId: string) => void;
}

export const useUrbanStore = create<UrbanStoreState>((set) => ({
  assets: initialAssets,
  incidents: seedData.incidents,
  observations: seedData.observations,
  missions: seedData.missions,
  events: [
    {
      id: "EVT-INIT-01",
      type: "incident_generated",
      asset_id: "COMMUNE-1623",
      message: "Jumeau numérique 3D géoréférencé initialisé · Commune de Bab Ezzouar",
      timestamp: "18:58:00",
    },
  ],
  selectedAssetId: null,
  selectedProblemId: null,

  activeAdminScope: "commune",
  appliedBatchIds: [],
  fieldUpdates: [
    {
      id: "UPD-INIT-01",
      timestamp: "04/12/2026 · 17:30",
      source: "Cadastre APC Bab Ezzouar + Relevés terrain",
      operator: "Brigade Technique Commune 1623",
      summary: "Socle initial : 42 bâtiments, 10 axes, 25 carrefours, 20 signalements vérifiés.",
      targetId: "COMMUNE-1623",
      kind: "new_problem",
    },
  ],
  mapsDirectOpen: false,
  activeGpsTarget: null,
  gpsVerificationStatus: null,

  scenarioConfig: DEFAULT_BALANCED_SCENARIO,
  nodes: initialWorld.nodes,
  edges: initialWorld.edges,
  signals: initialWorld.signals,
  parkingZones: initialWorld.parkingZones,
  agents: initialWorld.agents,
  conflicts: [],
  telemetryHistory: [],
  predictions: [],
  recommendations: [],
  recommendationStatuses: {},
  whatIfPreview: null,
  mobilityEvents: [],
  selectedAgentId: null,
  selectedParkingId: null,
  selectedSignalId: null,
  simRunning: false,
  simSpeed: 1,
  simTimeS: 0,
  conflictEvents: 0,
  throughputArrivals: 0,
  comparisonReport: null,

  uiLang: "fr",
  sceneCompareMode: "reality",
  splitRatio: 1,
  isAnimatingCompare: false,
  problems: initialVerifiedProblems,
  detections: detectionsData as CvDetection[],
  businesses: businessesData as BusinessEntity[],
  sensors: sensorsData as SimulatedSensor[],
  citizenReports: [
    {
      id: "MT-2026-0148",
      title: "Passage piéton absent — Groupe Scolaire 8 Mai",
      detectedType: "missing_school_crosswalk",
      zone: "Groupe Scolaire 8 Mai (ROAD-004)",
      coordinates: [36, 55],
      lat: 36.719504,
      lng: 3.188603,
      status: "Intervention planifiée",
      assignedService: "Service Voirie APC",
      humanValidated: true,
      humanNote: "Validé par chef de service voirie · Marquage zébré + zone 30 planifiés.",
      followersCount: 14,
      createdAt: "05/12/2026 · 09:40",
      anonymized: true,
      hasPhoto: true,
      gpsAccuracyM: 4,
      aiConfidence: 0.94,
      aiVerificationNote: "Photo + vocal Darija vérifiés · Cohérence 94% · Doublons fusionnés (2)",
    },
    {
      id: "MT-2026-0149",
      title: "Problème de poubelle & sacs éventrés devant CFPA",
      detectedType: "overflowing_bin",
      zone: "CFPA Ben Mahdi Lounès · Rue SEAAL",
      coordinates: [176.5, 164.2],
      lat: 36.71852,
      lng: 3.190178,
      status: "Affecté",
      assignedService: "Régie Propreté Netcom",
      humanValidated: true,
      humanNote: "Affecté à Netcom pour pose abri bacs fermés.",
      followersCount: 9,
      photoPreviewUrl: "/evidence/poubelle_cfpa_terrain.jpg",
      createdAt: "05/12/2026 · 14:15",
      anonymized: true,
      hasPhoto: true,
      gpsAccuracyM: 3,
      aiConfidence: 0.98,
      aiVerificationNote: "Photo terrain vérifiée + périmètre Bab Ezzouar 1623 confirmé.",
    },
    {
      id: "MT-2026-0150",
      title: "Candélabre éteint — Rue Médiane Cité Sud",
      detectedType: "broken_streetlight",
      zone: "Rue Médiane Cité Sud (LAMP-0009)",
      coordinates: [-22, 92],
      lat: 36.719171,
      lng: 3.187953,
      status: "En vérification",
      assignedService: "À affecter",
      humanValidated: false,
      followersCount: 5,
      createdAt: "05/12/2026 · 18:10",
      anonymized: true,
      hasPhoto: true,
      gpsAccuracyM: 6,
      aiConfidence: 0.89,
      aiVerificationNote: "IA propose : Éclairage public (89%) · En attente de validation humaine.",
    },
  ],
  selectedDetectionId: null,
  focusedProblemId: null,
  showDetectionsLayer: false,
  showSensorsLayer: false,
  showAiBinsLayer: false,
  showEnvAuditLayer: false,
  activeUserRole: "municipality_admin",
  notifications: [
    {
      id: "NOTIF-01",
      title: "Signalement MT-2026-0149 affecté",
      message: "Régie Propreté Netcom affectée devant CFPA Ben Mahdi Lounès.",
      targetId: "MT-2026-0149",
      timestamp: "05/12 · 14:20",
      read: false,
      kind: "ops",
    },
    {
      id: "NOTIF-02",
      title: "Annonce Commune Bab Ezzouar",
      message: "Campagne de vérification terrain des bâtiments Cité 8 Mai en cours.",
      timestamp: "05/12 · 11:00",
      read: false,
      kind: "citizen",
    },
    {
      id: "NOTIF-03",
      title: "Dossier MT-2026-0150 en attente IA",
      message: "Candélabre éteint Rue Médiane (confiance 89%) à valider par agent.",
      targetId: "MT-2026-0150",
      timestamp: "05/12 · 18:11",
      read: false,
      kind: "ai",
    },
  ],
  visionUrbainOpen: false,
  aiPageOpen: false,
  aiFocusedReportId: null,
  mobileAppOpen: false,
  mobileDockLayout: "docked",
  citizenSubTab: "mobile",
  activeMiniProjectId: null,
  iotAlertDispatched: {},
  demoActive: false,
  demoStep: 0,
  demoCameraTarget: null,

  cameraPreset: "perspective",
  renderMode: "solid",
  showTelemetryTags: false,
  activeTab: "madina",
  filterType: "all",
  layers: {
    boundaries: true,
    roads: true,
    buildings: true,
    street_lights: true,
    waste_bins: true,
    equipment: true,
    problems: true,
  },

  selectAsset: (assetId) =>
    set({
      selectedAssetId: assetId,
      selectedProblemId: null,
      selectedAgentId: null,
      selectedParkingId: null,
      selectedSignalId: null,
      selectedDetectionId: null,
    }),

  selectProblem: (problemId, flyTo = false) =>
    set((state) => {
      if (!problemId) {
        return { selectedProblemId: null, focusedProblemId: null };
      }
      const prob = state.problems.find((p) => p.id === problemId);
      const nextCam =
        flyTo && prob
          ? {
              position: [prob.position[0] + 34, 24, prob.position[2] + 34] as [
                number,
                number,
                number,
              ],
              target: [prob.position[0], 1, prob.position[2]] as [
                number,
                number,
                number,
              ],
            }
          : state.demoCameraTarget;
      return {
        selectedProblemId: problemId,
        selectedAssetId: null,
        selectedAgentId: null,
        selectedParkingId: null,
        selectedSignalId: null,
        selectedDetectionId: null,
        demoCameraTarget: nextCam,
      };
    }),

  focusCameraOn: (position, offset = [38, 28, 38]) =>
    set({
      demoCameraTarget: {
        position: [
          position[0] + offset[0],
          position[1] + offset[1],
          position[2] + offset[2],
        ],
        target: [position[0], Math.max(0.5, position[1]), position[2]],
      },
    }),

  selectAgent: (agentId) =>
    set({
      selectedAgentId: agentId,
      selectedAssetId: null,
      selectedProblemId: null,
      selectedParkingId: null,
      selectedSignalId: null,
      selectedDetectionId: null,
    }),
  selectParking: (parkingId) =>
    set({
      selectedParkingId: parkingId,
      selectedAssetId: null,
      selectedProblemId: null,
      selectedAgentId: null,
      selectedSignalId: null,
      selectedDetectionId: null,
    }),
  selectSignal: (signalId) =>
    set({
      selectedSignalId: signalId,
      selectedAssetId: null,
      selectedProblemId: null,
      selectedAgentId: null,
      selectedParkingId: null,
      selectedDetectionId: null,
    }),

  setCameraPreset: (cameraPreset) =>
    set((state) => {
      if (cameraPreset === "usthb") {
        return {
          cameraPreset,
          selectedProblemId: null,
          demoCameraTarget: null,
        };
      }
      const targetProb = state.selectedProblemId
        ? state.problems.find((item) => item.id === state.selectedProblemId)
        : null;
      if (!targetProb) {
        return { cameraPreset, demoCameraTarget: null };
      }
      const [px, , pz] = targetProb.position;
      const demoCameraTarget =
        cameraPreset === "aerial"
          ? {
              position: [px, 110, pz + 0.01] as [number, number, number],
              target: [px, 0, pz] as [number, number, number],
            }
          : cameraPreset === "street"
            ? {
                position: [px - 22, 6, pz + 20] as [number, number, number],
                target: [px + 4, 2, pz - 4] as [number, number, number],
              }
            : {
                position: [px + 34, 24, pz + 34] as [number, number, number],
                target: [px, 1, pz] as [number, number, number],
              };
      return { cameraPreset, demoCameraTarget };
    }),
  setRenderMode: (renderMode) => set({ renderMode }),
  toggleTelemetryTags: () =>
    set((state) => ({ showTelemetryTags: !state.showTelemetryTags })),
  setActiveTab: (activeTab) => set({ activeTab }),
  toggleLayer: (layer) =>
    set((state) => ({
      layers: {
        ...state.layers,
        [layer]: !state.layers[layer],
      },
    })),
  setFilterType: (filterType) => set({ filterType }),

  setActiveAdminScope: (activeAdminScope) => set({ activeAdminScope }),

  setMapsDirectOpen: (mapsDirectOpen) =>
    set((state) => ({
      mapsDirectOpen,
      ...(mapsDirectOpen && state.mobileAppOpen && state.mobileDockLayout === "docked"
        ? { mobileAppOpen: false }
        : {}),
    })),

  goToGpsDirect: (lat, lng, label) => {
    const result = verifyBabEzzouarGps(lat, lng);
    if (!result.valid) {
      set({ gpsVerificationStatus: result });
      return result;
    }

    const [rawX, rawZ] = result.localCoords;

    set({
      gpsVerificationStatus: result,
      activeGpsTarget: {
        lat: result.lat,
        lng: result.lng,
        x: rawX,
        z: rawZ,
        label,
        in3dSector: result.in3dSector,
      },
      demoCameraTarget: {
        position: [rawX + 65, 48, rawZ + 65],
        target: [rawX, 2, rawZ],
      },
    });
    return result;
  },

  clearGpsStatus: () => set({ gpsVerificationStatus: null, activeGpsTarget: null }),

  toggleProblemResolved: (problemId) =>
    set((state) => {
      const target = state.problems.find((p) => p.id === problemId);
      if (!target) return state;
      const nextResolved = !target.resolved;
      const nowTime = new Date().toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const rec: FieldUpdateRecord = {
        id: `UPD-${Date.now().toString().slice(-5)}`,
        timestamp: `05/12/2026 · ${nowTime}`,
        source: "Contrôle terrain post-intervention",
        operator: "Opérateur Digital Twin",
        summary: nextResolved
          ? `${problemId} marqué résolu sur le terrain (${target.zone}).`
          : `${problemId} réouvert après contre-visite.`,
        targetId: problemId,
        kind: "problem_resolved",
      };
      return {
        problems: state.problems.map((p) =>
          p.id === problemId ? { ...p, resolved: nextResolved } : p
        ),
        fieldUpdates: [rec, ...state.fieldUpdates].slice(0, 30),
      };
    }),

  applyFieldSurveyBatch: (batchId) =>
    set((state) => {
      if (state.appliedBatchIds.includes(batchId)) return state;
      const batch = FIELD_SURVEY_BATCHES.find((b) => b.id === batchId);
      if (!batch) return state;

      let nextAssets = [...state.assets];
      for (const floorUpd of batch.buildingFloorUpdates) {
        nextAssets = nextAssets.map((a) => {
          if (a.asset_id !== floorUpd.assetId) return a;
          return {
            ...a,
            floors: floorUpd.floors,
            data_source: batch.source,
            last_inspection: "05/12/2026",
            telemetry: {
              metricLabel: "Étages",
              metricValue: `${floorUpd.floors} niveaux`,
            },
            metadata: {
              ...a.metadata,
              floors: floorUpd.floors,
              ...(floorUpd.usage ? { usage: floorUpd.usage } : {}),
            },
            history: [
              {
                id: `HIS-${a.asset_id}-${Date.now()}`,
                date: "05/12/2026",
                action: "Mise à jour étages (Relevé terrain)",
                detail: `${floorUpd.floors} étages confirmés depuis ${batch.source}.`,
                actor: "Cadastre APC",
              },
              ...a.history,
            ],
          };
        });
      }

      for (const statusUpd of batch.assetStatusUpdates) {
        const target = AssetManager.getById(nextAssets, statusUpd.assetId);
        if (target) {
          const tel = AssetSystem.telemetryForStatus(target, statusUpd.status);
          nextAssets = AssetManager.withStatus(nextAssets, statusUpd.assetId, statusUpd.status, tel);
          nextAssets = AssetManager.appendHistory(nextAssets, statusUpd.assetId, {
            date: "05/12/2026",
            action: `Relevé terrain (${statusUpd.status.toUpperCase()})`,
            detail: statusUpd.note,
            actor: batch.source,
          });
        }
      }

      const existingProbIds = new Set(state.problems.map((p) => p.id));
      const addedProblems = batch.newProblems.filter((p) => !existingProbIds.has(p.id));
      const nextProblems = [...addedProblems, ...state.problems];

      const rec: FieldUpdateRecord = {
        id: `UPD-${batch.id}`,
        timestamp: batch.date,
        source: batch.source,
        operator: "Synchronisation Lot Autorisé",
        summary: `${batch.title} (+${addedProblems.length} signalements, +${batch.buildingFloorUpdates.length} relevés étages)`,
        targetId: addedProblems[0]?.id ?? batch.id,
        kind: "new_problem",
      };

      const firstAdded = addedProblems[0];
      return {
        assets: nextAssets,
        problems: nextProblems,
        appliedBatchIds: [...state.appliedBatchIds, batchId],
        fieldUpdates: [rec, ...state.fieldUpdates].slice(0, 30),
        selectedProblemId: firstAdded?.id ?? state.selectedProblemId,
        demoCameraTarget: firstAdded
          ? {
              position: [firstAdded.position[0] + 36, 26, firstAdded.position[2] + 36],
              target: [firstAdded.position[0], 1, firstAdded.position[2]],
            }
          : state.demoCameraTarget,
      };
    }),

  submitFieldProblem: (input) =>
    set((state) => {
      const nextNum = state.problems.length + 1;
      const nextId = `PROB-${String(nextNum).padStart(3, "0")}`;
      const geo = localToLatLng(input.x, input.z);
      const yPos = input.type === "pothole" ? 0 : 0.16;
      const dims: [number, number, number] =
        input.type === "broken_streetlight"
          ? [1.8, 7.8, 1.8]
          : input.type === "pothole"
            ? [5.2, 0.14, 4.2]
            : [4.2, 0.45, 3.2];

      const created = enrichVerifiedProblem({
        id: nextId,
        uid: toPersistentUid(nextId),
        type: input.type,
        title: input.title.trim(),
        position: [input.x, yPos, input.z],
        dimensions: dims,
        severity: input.severity ?? 0.82,
        accessibilityWeight: 1.35,
        estimatedCostDzd: 240000,
        photoId: `TERRAIN-${nextId}`,
        zone: input.zone.trim() || "Commune de Bab Ezzouar",
        fix: input.fix.trim() || "Intervention technique planifiée",
        lat: geo.lat,
        lng: geo.lng,
        verificationStatus: "verified",
        verifiedBy: input.verifiedBy.trim() || "Relevé terrain certifié",
        verifiedAt: "05/12/2026",
        sourceType: input.sourceType,
        resolved: false,
      });

      const nowTime = new Date().toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const rec: FieldUpdateRecord = {
        id: `UPD-${nextId}`,
        timestamp: `05/12/2026 · ${nowTime}`,
        source: input.sourceType,
        operator: input.verifiedBy || "Agent terrain",
        summary: `Nouveau problème vérifié ajouté : ${created.title}`,
        targetId: nextId,
        kind: "new_problem",
      };

      return {
        problems: [created, ...state.problems],
        selectedProblemId: nextId,
        selectedAssetId: null,
        layers: { ...state.layers, problems: true },
        fieldUpdates: [rec, ...state.fieldUpdates].slice(0, 30),
        demoCameraTarget: {
          position: [input.x + 34, 24, input.z + 34],
          target: [input.x, 1, input.z],
        },
      };
    }),

  updateBuildingFloors: (assetId, floors, source) =>
    set((state) => {
      const target = AssetManager.getById(state.assets, assetId);
      if (!target || target.asset_type !== "building") return state;
      const nextAssets = state.assets.map((a) => {
        if (a.asset_id !== assetId) return a;
        return {
          ...a,
          floors,
          data_source: source,
          last_inspection: "05/12/2026",
          telemetry: {
            metricLabel: "Étages",
            metricValue: `${floors} niveaux`,
          },
          metadata: { ...a.metadata, floors },
          history: [
            {
              id: `HIS-${assetId}-${Date.now()}`,
              date: "05/12/2026",
              action: "Mise à jour étages",
              detail: `${floors} étages renseignés (${source}).`,
              actor: source,
            },
            ...a.history,
          ],
        };
      });
      const rec: FieldUpdateRecord = {
        id: `UPD-FLR-${Date.now().toString().slice(-4)}`,
        timestamp: "05/12/2026",
        source,
        operator: "Agent Cadastre",
        summary: `${target.name} (${assetId}) : ${floors} étages vérifiés.`,
        targetId: assetId,
        kind: "building_floors",
      };
      return {
        assets: nextAssets,
        fieldUpdates: [rec, ...state.fieldUpdates].slice(0, 30),
      };
    }),

  setAssetStatus: (assetId, status) =>
    set((state) => {
      const target = AssetManager.getById(state.assets, assetId);
      if (!target || target.status === status) return state;
      const nextTelemetry = AssetSystem.telemetryForStatus(target, status);
      let nextAssets = AssetManager.withStatus(
        state.assets,
        assetId,
        status,
        nextTelemetry
      );
      nextAssets = AssetManager.appendHistory(nextAssets, assetId, {
        date: new Date().toLocaleDateString("fr-FR"),
        action: `Statut changé → ${status.toUpperCase()}`,
        detail: "Mise à jour manuelle depuis l'inspecteur Digital Twin.",
        actor: "Opérateur Jumeau 3D",
      });
      const evt = eventManager.createEvent(
        "asset_status_changed",
        assetId,
        `${assetId} passé en statut ${status.toUpperCase()}`
      );
      return {
        assets: nextAssets,
        events: [evt, ...state.events].slice(0, 30),
      };
    }),

  generateIncident: ({ assetId, severity, sourceType, customTitle }) =>
    set((state) => {
      const result = IncidentSystem.generateIncident({
        assets: state.assets,
        incidents: state.incidents,
        observations: state.observations,
        assetId,
        severity,
        sourceType,
        customTitle,
      });
      return {
        assets: result.assets,
        incidents: result.incidents,
        observations: result.observations,
        events: [...result.events, ...state.events].slice(0, 30),
        selectedAssetId: assetId,
        selectedProblemId: null,
        selectedAgentId: null,
        selectedParkingId: null,
        selectedSignalId: null,
      };
    }),

  advanceIncident: (incidentId) =>
    set((state) => {
      const result = IncidentSystem.advanceStage({
        assets: state.assets,
        incidents: state.incidents,
        missions: state.missions,
        incidentId,
      });
      return {
        assets: result.assets,
        incidents: result.incidents,
        missions: result.missions,
        events: [...result.events, ...state.events].slice(0, 30),
      };
    }),

  resolveIncident: (incidentId) =>
    set((state) => {
      const result = IncidentSystem.resolveIncident({
        assets: state.assets,
        incidents: state.incidents,
        missions: state.missions,
        incidentId,
      });
      return {
        assets: result.assets,
        incidents: result.incidents,
        missions: result.missions,
        events: [...result.events, ...state.events].slice(0, 30),
      };
    }),

  setSimRunning: (simRunning) => set({ simRunning }),
  setSimSpeed: (simSpeed) => set({ simSpeed }),

  stepMobility: () =>
    set((state) => {
      const maxSimS = state.scenarioConfig.durationMinutes * 60;
      if (state.simTimeS >= maxSimS) {
        return { simRunning: false };
      }

      let edges = state.edges;
      let signals = state.signals;
      let parkingZones = state.parkingZones;
      let agents = state.agents;
      let conflicts = state.conflicts;
      let conflictEvents = state.conflictEvents;
      let throughputArrivals = state.throughputArrivals;
      let simTimeS = state.simTimeS;
      const newMobEvents: MobilitySimEvent[] = [];

      for (let s = 0; s < state.simSpeed; s++) {
        simTimeS += 1;
        const stepped = stepSimulationTick({
          nodes: state.nodes,
          edges,
          signals,
          parkingZones,
          agents,
          conflicts,
          config: state.scenarioConfig,
          simTimeS,
          dt: 1,
          conflictEvents,
          throughputArrivals,
          hazards: state.problems,
          hazardsMitigated: state.sceneCompareMode !== "reality",
        });
        edges = stepped.edges;
        signals = stepped.signals;
        parkingZones = stepped.parkingZones;
        agents = stepped.agents;
        conflicts = stepped.conflicts;
        conflictEvents = stepped.conflictEvents;
        throughputArrivals = stepped.throughputArrivals;
        if (stepped.events.length > 0) {
          newMobEvents.push(...stepped.events);
        }
      }

      const latestKpis = computeMobilityKPIs({
        agents,
        signals,
        parkingZones,
        conflicts,
        conflictEvents,
        throughputArrivals,
      });
      const sample: TelemetrySample = {
        simTimeS,
        congestionIndex: latestKpis.congestionIndex,
        avgQueueLength: latestKpis.avgQueueLength,
        parkingOccupancyPct: latestKpis.parkingOccupancyPct,
        conflictEvents,
      };
      const telemetryHistory = [...state.telemetryHistory, sample].slice(-24);
      const predictions = forecastUrbanConditions(telemetryHistory, latestKpis);
      const recommendations = generateUrbanRecommendations({
        agents,
        signals,
        parkingZones,
        edges: state.edges,
        conflicts,
        predictions,
        config: state.scenarioConfig,
        existingStatuses: state.recommendationStatuses,
      });

      const domainEventsFromMob: DomainEvent[] = newMobEvents.slice(0, 2).map((me) => ({
        id: me.id,
        type: "incident_generated",
        asset_id: me.targetId,
        message: me.summary,
        timestamp: `T+${simTimeS}s`,
      }));

      return {
        edges,
        signals,
        parkingZones,
        agents,
        conflicts,
        telemetryHistory,
        predictions,
        recommendations,
        simTimeS,
        conflictEvents,
        throughputArrivals,
        mobilityEvents: [...newMobEvents, ...state.mobilityEvents].slice(0, 25),
        events:
          domainEventsFromMob.length > 0
            ? [...domainEventsFromMob, ...state.events].slice(0, 30)
            : state.events,
      };
    }),

  resetMobility: () =>
    set((state) => {
      const world = createMobilityWorld(state.scenarioConfig);
      return {
        nodes: world.nodes,
        edges: world.edges,
        signals: world.signals,
        parkingZones: world.parkingZones,
        agents: world.agents,
        conflicts: [],
        telemetryHistory: [],
        predictions: [],
        recommendations: [],
        whatIfPreview: null,
        simTimeS: 0,
        conflictEvents: 0,
        throughputArrivals: 0,
        mobilityEvents: [],
      };
    }),

  applyStrategy: (strategy) =>
    set((state) => {
      const preset = STRATEGY_PRESETS[strategy];
      const nextConfig: MobilityScenarioConfig = {
        ...state.scenarioConfig,
        ...preset,
        name: preset.label,
      };
      const world = createMobilityWorld(nextConfig);
      const evt = eventManager.createEvent(
        "asset_status_changed",
        nextConfig.id,
        `Stratégie appliquée : ${preset.label}`
      );
      return {
        scenarioConfig: nextConfig,
        nodes: world.nodes,
        edges: world.edges,
        signals: world.signals,
        parkingZones: world.parkingZones,
        agents: world.agents,
        conflicts: [],
        telemetryHistory: [],
        predictions: [],
        recommendations: [],
        recommendationStatuses: {},
        whatIfPreview: null,
        simTimeS: 0,
        conflictEvents: 0,
        throughputArrivals: 0,
        mobilityEvents: [],
        comparisonReport: null,
        events: [evt, ...state.events].slice(0, 30),
      };
    }),

  updateScenarioConfig: (patch) =>
    set((state) => {
      const nextConfig: MobilityScenarioConfig = {
        ...state.scenarioConfig,
        ...patch,
      };
      const { nodes, edges } = createRoadNetwork(
        nextConfig.cyclingRoadSpacePercent,
        nextConfig.protectedBikeLanes
      );
      const closedRoadIds = new Set(
        state.edges.filter((e) => e.isClosed).map((e) => e.roadId)
      );
      const mergedEdges = edges.map((e) =>
        closedRoadIds.has(e.roadId) ? { ...e, isClosed: true } : e
      );
      const nextParking = createParkingZones(
        nextConfig.parkingCapacityLevel,
        nextConfig.additionalSpacesPerZone
      );
      return {
        scenarioConfig: nextConfig,
        nodes,
        edges: mergedEdges,
        parkingZones: nextParking,
        comparisonReport: null,
      };
    }),

  toggleRoadClosure: (roadId) =>
    set((state) => {
      const currentlyClosed = state.edges.some(
        (e) => e.roadId === roadId && e.isClosed
      );
      const edges = setRoadClosureConsistent(
        state.edges,
        roadId,
        !currentlyClosed
      );
      const isNowClosed = !currentlyClosed;
      const evt = eventManager.createEvent(
        "incident_generated",
        roadId,
        isNowClosed
          ? `${roadId} marquée fermée (travaux / sécurité)`
          : `${roadId} réouverte`
      );
      return {
        edges,
        events: [evt, ...state.events].slice(0, 30),
      };
    }),

  toggleRoadBikeLane: (roadId) =>
    set((state) => {
      const edges = state.edges.map((e) =>
        e.roadId === roadId
          ? { ...e, hasProtectedBikeLane: !e.hasProtectedBikeLane }
          : e
      );
      return { edges };
    }),

  addParkingBonus: (parkingId, extraSpaces) =>
    set((state) => {
      const parkingZones = state.parkingZones.map((pz) => {
        if (pz.parking_id !== parkingId) return pz;
        const capacity = pz.capacity + extraSpaces;
        const available = Math.max(0, capacity - pz.occupied);
        return { ...pz, capacity, available };
      });
      return { parkingZones };
    }),

  runComparison: () =>
    set((state) => ({
      comparisonReport: runBaselineVsScenarioComparison(state.scenarioConfig),
    })),

  previewRecommendation: (recId) =>
    set((state) => {
      const rec = state.recommendations.find((r) => r.id === recId);
      if (!rec) return state;
      return {
        whatIfPreview: runBaselineVsScenarioComparison(
          state.scenarioConfig,
          `Prévisualisation · ${rec.targetAsset}`
        ),
      };
    }),

  acceptRecommendation: (recId) =>
    set((state) => ({
      recommendationStatuses: {
        ...state.recommendationStatuses,
        [recId]: "accepted",
      },
    })),

  rejectRecommendation: (recId) =>
    set((state) => ({
      recommendationStatuses: {
        ...state.recommendationStatuses,
        [recId]: "rejected",
      },
    })),

  setUiLang: (uiLang) => set({ uiLang }),
  setSceneCompareMode: (sceneCompareMode) =>
    set({
      sceneCompareMode,
      isAnimatingCompare: false,
      splitRatio:
        sceneCompareMode === "reality"
          ? 1
          : sceneCompareMode === "optimized"
            ? 0
            : 0.5,
    }),
  setSplitRatio: (splitRatio) =>
    set({
      splitRatio: Math.max(0, Math.min(1, splitRatio)),
    }),
  setIsAnimatingCompare: (isAnimatingCompare) => set({ isAnimatingCompare }),
  selectDetection: (selectedDetectionId) =>
    set({
      selectedDetectionId,
      selectedAssetId: null,
      selectedProblemId: null,
      selectedAgentId: null,
      selectedParkingId: null,
      selectedSignalId: null,
    }),
  setFocusedProblemId: (focusedProblemId) => set({ focusedProblemId }),
  toggleDetectionsLayer: () =>
    set((state) => ({ showDetectionsLayer: !state.showDetectionsLayer })),
  toggleSensorsLayer: () =>
    set((state) => ({ showSensorsLayer: !state.showSensorsLayer })),
  toggleAiBinsLayer: () =>
    set((state) => ({ showAiBinsLayer: !state.showAiBinsLayer })),
  toggleEnvAuditLayer: () =>
    set((state) => ({ showEnvAuditLayer: !state.showEnvAuditLayer })),
  setActiveUserRole: (activeUserRole) => set({ activeUserRole }),
  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    })),
  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),
  confirmCitizenReport: (reportId) =>
    set((state) => {
      const target = state.citizenReports.find((r) => r.id === reportId);
      if (!target) return state;
      const nextCount = (target.followersCount ?? 1) + 1;
      const notif: SystemNotification = {
        id: `NOTIF-CONF-${Date.now()}`,
        title: `Confirmation citoyenne (${reportId})`,
        message: `${nextCount} habitants confirment : ${target.title}.`,
        targetId: reportId,
        timestamp: new Date().toLocaleTimeString("fr-FR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        read: false,
        kind: "citizen",
      };
      return {
        citizenReports: state.citizenReports.map((r) =>
          r.id === reportId ? { ...r, followersCount: nextCount } : r
        ),
        notifications: [notif, ...state.notifications].slice(0, 25),
      };
    }),
  addCitizenReport: (report) =>
    set((state) => {
      const nextNum = 151 + state.citizenReports.length;
      const nextId = `MT-2026-0${nextNum}`;
      const geo = localToLatLng(report.coordinates[0], report.coordinates[1]);
      const nowLabel = new Date().toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const next: CitizenReport = {
        ...report,
        id: nextId,
        lat: report.lat ?? geo.lat,
        lng: report.lng ?? geo.lng,
        status: "En vérification",
        assignedService: "À affecter",
        humanValidated: false,
        followersCount: 1,
        createdAt: nowLabel,
      };
      const notif: SystemNotification = {
        id: `NOTIF-${nextId}`,
        title: `Nouveau signalement ${nextId}`,
        message: `${report.title} (${report.zone}) soumis pour validation humaine.`,
        targetId: nextId,
        timestamp: nowLabel,
        read: false,
        kind: "citizen",
      };
      return {
        citizenReports: [next, ...state.citizenReports],
        notifications: [notif, ...state.notifications].slice(0, 25),
      };
    }),
  advanceCitizenReport: (reportId, resolutionNote) =>
    set((state) => {
      const flow: CitizenReportStatus[] = [
        "Reçu",
        "En vérification",
        "Validé",
        "Affecté",
        "Intervention planifiée",
        "En cours",
        "Résolu",
      ];
      let emittedNotif: SystemNotification | null = null;
      const nextReports = state.citizenReports.map((r) => {
        if (r.id !== reportId || r.status === "Rejeté") return r;
        const idx = flow.indexOf(r.status);
        const nextStatus =
          idx >= 0 ? flow[Math.min(idx + 1, flow.length - 1)] : "Validé";
        emittedNotif = {
          id: `NOTIF-${reportId}-${nextStatus}-${Date.now()}`,
          title: `${reportId} → ${nextStatus}`,
          message:
            nextStatus === "Résolu" && resolutionNote
              ? resolutionNote
              : `Statut mis à jour pour ${r.title}.`,
          targetId: reportId,
          timestamp: new Date().toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          read: false,
          kind: "ops",
        };
        return {
          ...r,
          status: nextStatus,
          humanNote:
            nextStatus === "Résolu" && resolutionNote
              ? resolutionNote
              : r.humanNote,
        };
      });
      return {
        citizenReports: nextReports,
        notifications: emittedNotif
          ? [emittedNotif, ...state.notifications].slice(0, 25)
          : state.notifications,
      };
    }),
  validateCitizenReport: (reportId, service, overrideType) =>
    set((state) => {
      const target = state.citizenReports.find((r) => r.id === reportId);
      if (!target) return state;
      const finalType = overrideType ?? target.detectedType;
      const [cx, cz] = target.coordinates;
      const geo = localToLatLng(cx, cz);

      const newProbId = `PROB-${String(state.problems.length + 22).padStart(3, "0")}`;
      const newProblem = enrichVerifiedProblem({
        id: newProbId,
        uid: toPersistentUid(newProbId),
        type: finalType,
        title: target.title,
        position: [cx, finalType === "pothole" ? 0 : 0.16, cz],
        dimensions: [4.2, 0.45, 3.2],
        severity: Math.max(0.75, target.aiConfidence ?? 0.85),
        accessibilityWeight: 1.35,
        estimatedCostDzd: 210000,
        photoId: target.id,
        zone: target.zone,
        fix: `Intervention affectée à : ${service}`,
        lat: target.lat ?? geo.lat,
        lng: target.lng ?? geo.lng,
        verifiedBy: `Supervision Humaine APC (${service})`,
        sourceType: "Signalement citoyen validé (Brique 2)",
        evidencePhotos: target.photoPreviewUrl
          ? [{ url: target.photoPreviewUrl, caption: `${target.id} · Preuve citoyenne anonymisée (Loi 18-07)` }]
          : undefined,
      });

      const rec: FieldUpdateRecord = {
        id: `UPD-${target.id}`,
        timestamp: "05/12/2026",
        source: `Brique 2 · Supervision APC → ${service}`,
        operator: "Agent Habilité Commune 1623",
        summary: `Dossier ${target.id} validé et ancré sur le jumeau 3D (${newProbId}).`,
        targetId: newProbId,
        kind: "new_problem",
      };

      const notif: SystemNotification = {
        id: `NOTIF-VAL-${target.id}-${Date.now()}`,
        title: `${target.id} validé & ancré 3D`,
        message: `Affecté à ${service} (${newProbId}).`,
        targetId: newProbId,
        timestamp: new Date().toLocaleTimeString("fr-FR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        read: false,
        kind: "ops",
      };

      return {
        citizenReports: state.citizenReports.map((r) =>
          r.id === reportId
            ? {
                ...r,
                detectedType: finalType,
                status: "Affecté",
                assignedService: service,
                humanValidated: true,
                humanNote: `Validé manuellement et affecté à ${service} (ancré ${newProbId}).`,
              }
            : r
        ),
        problems: [newProblem, ...state.problems],
        fieldUpdates: [rec, ...state.fieldUpdates].slice(0, 30),
        notifications: [notif, ...state.notifications].slice(0, 25),
        selectedProblemId: newProbId,
        demoCameraTarget: {
          position: [cx + 36, 26, cz + 36],
          target: [cx, 1, cz],
        },
      };
    }),
  rejectCitizenReport: (reportId, reason) =>
    set((state) => ({
      citizenReports: state.citizenReports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: "Rejeté",
              humanValidated: false,
              humanNote: `Rejeté par agent : ${reason}`,
            }
          : r
      ),
    })),
  resolveCitizenReport: (reportId, resolutionNote) =>
    set((state) => {
      const target = state.citizenReports.find((r) => r.id === reportId);
      if (!target || target.status === "Rejeté") return state;
      const timestamp = new Date().toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const notif: SystemNotification = {
        id: `NOTIF-${reportId}-Résolu-${Date.now()}`,
        title: `${reportId} → Résolu`,
        message: resolutionNote || `Problème résolu : ${target.title}.`,
        targetId: reportId,
        timestamp,
        read: false,
        kind: "ops",
      };
      return {
        citizenReports: state.citizenReports.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status: "Résolu",
                humanValidated: true,
                humanNote: resolutionNote || r.humanNote,
              }
            : r
        ),
        problems: state.problems.map((p) =>
          p.photoId === reportId ? { ...p, resolved: true } : p
        ),
        notifications: [notif, ...state.notifications].slice(0, 25),
      };
    }),
  startDemo: () =>
    set({
      demoActive: true,
      demoStep: 0,
      sceneCompareMode: "reality",
      splitRatio: 1,
      activeTab: "madina",
      focusedProblemId: null,
      selectedAgentId: null,
      selectedParkingId: null,
      selectedSignalId: null,
      selectedDetectionId: null,
    }),
  stopDemo: () =>
    set({
      demoActive: false,
      focusedProblemId: null,
      cameraPreset: "perspective",
      demoCameraTarget: null,
    }),
  setDemoStep: (demoStep) => set({ demoStep }),
  setDemoCameraTarget: (demoCameraTarget) => set({ demoCameraTarget }),
  setVisionUrbainOpen: (visionUrbainOpen) => set({ visionUrbainOpen }),
  setAiPageOpen: (aiPageOpen) =>
    set((state) => ({
      aiPageOpen,
      ...(aiPageOpen ? {} : { aiFocusedReportId: null }),
      ...(aiPageOpen && state.mobileAppOpen && state.mobileDockLayout === "docked"
        ? {}
        : {}),
    })),
  setAiFocusedReportId: (aiFocusedReportId) => set({ aiFocusedReportId }),
  setMobileAppOpen: (mobileAppOpen) =>
    set((state) => ({
      mobileAppOpen,
      ...(mobileAppOpen && state.mapsDirectOpen && state.mobileDockLayout === "docked"
        ? { mapsDirectOpen: false }
        : {}),
    })),
  setMobileDockLayout: (mobileDockLayout) => set({ mobileDockLayout }),
  setCitizenSubTab: (citizenSubTab) => set({ citizenSubTab }),
  selectMiniProject: (sceneId, options) =>
    set((state) => {
      if (!sceneId) {
        return {
          activeMiniProjectId: null,
          selectedProblemId: null,
          selectedAssetId: null,
          focusedProblemId: null,
          demoCameraTarget: null,
          cameraPreset: "perspective",
        };
      }
      const scene = VISION_URBAIN_MINI_PROJECTS.find((item) => item.id === sceneId);
      if (!scene) return state;

      const targetMode: SceneCompareMode =
        options?.mode ??
        (state.sceneCompareMode === "reality" ? "split" : state.sceneCompareMode);

      const isIot = Boolean(scene.iotDetails);

      return {
        activeMiniProjectId: scene.id,
        selectedProblemId: isIot ? null : scene.problemId,
        focusedProblemId: isIot ? null : scene.problemId,
        selectedAssetId: isIot ? scene.iotDetails!.buildingId : null,
        selectedAgentId: null,
        selectedParkingId: null,
        selectedSignalId: null,
        selectedDetectionId: null,
        demoActive: false,
        layers: { ...state.layers, problems: true, buildings: true },
        demoCameraTarget: scene.mapCamera,
        sceneCompareMode: targetMode,
        splitRatio:
          targetMode === "split"
            ? scene.recommendedSplitRatio
            : targetMode === "reality"
              ? 1
              : 0,
        visionUrbainOpen: options?.closeDrawer ? false : state.visionUrbainOpen,
      };
    }),
  triggerIotAiAlert: (sceneId) =>
    set((state) => {
      const scene = VISION_URBAIN_MINI_PROJECTS.find((item) => item.id === sceneId);
      if (!scene?.iotDetails) return state;
      const d = scene.iotDetails;
      const nowLabel = new Date().toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const notif: SystemNotification = {
        id: `NOTIF-IOT-${scene.id}-${Date.now()}`,
        title: `IA Urgence · ${d.buildingName}`,
        message: `${d.sensorId} (${d.floor} · ${d.unitNumber}) → Pompiers, Police, Responsable & Citoyens alertés.`,
        targetId: d.buildingId,
        timestamp: nowLabel,
        read: false,
        kind: "ai",
      };
      return {
        iotAlertDispatched: { ...state.iotAlertDispatched, [scene.id]: true },
        notifications: [notif, ...state.notifications].slice(0, 25),
      };
    }),
}));
