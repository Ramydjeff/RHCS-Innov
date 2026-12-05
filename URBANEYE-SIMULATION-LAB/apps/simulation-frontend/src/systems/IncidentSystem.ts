import type { AssetStatus } from "../assets/asset.types";
import { AssetManager } from "../core/AssetManager";
import { eventManager, type DomainEvent } from "../core/EventManager";
import type { Asset } from "../entities/Asset";
import {
  INCIDENT_STAGES,
  type Incident,
  type IncidentPriority,
  type IncidentStage,
} from "../entities/Incident";
import type { Mission } from "../entities/Mission";
import type { Observation, ObservationSource } from "../entities/Observation";
import { AssetSystem } from "./AssetSystem";

function formatDateShort(): string {
  return new Date().toLocaleDateString("fr-FR");
}

function formatTimeShort(): string {
  return new Date().toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function defaultIncidentTemplate(asset: Asset, severity: "warning" | "critical") {
  switch (asset.asset_type) {
    case "street_light":
      return {
        title:
          severity === "critical"
            ? "Panne complète d'éclairage"
            : "Baisse de tension luminaire",
        description:
          severity === "critical"
            ? "Perte d'alimentation détectée sur le mât d'éclairage."
            : "Rendement lumineux chuté sous le seuil nominal (42%).",
        team: "Équipe Éclairage Public",
        action: "Diagnostic câble & remplacement driver LED",
      };
    case "waste_bin":
      return {
        title:
          severity === "critical"
            ? "Débordement de conteneur"
            : "Seuil de remplissage élevé",
        description: "Taux de remplissage critique nécessitant une collecte.",
        team: "Équipe Propreté Urbaine",
        action: "Collecte d'urgence & remise à zéro capteur",
      };
    case "building":
      return {
        title:
          severity === "critical"
            ? "Surchauffe poste technique"
            : "Pic de consommation électrique",
        description: "Alerte télémétrie énergétique sur le bâtiment.",
        team: "Équipe Maintenance Bâtiments",
        action: "Délestage & contrôle tableau TGBT",
      };
    case "road_segment":
      return {
        title: "Dégradation / obstruction voirie",
        description: "Anomalie de surface signalée sur l'axe routier.",
        team: "Équipe Voirie & Signalisation",
        action: "Sécurisation périmètre & réfection ponctuelle",
      };
    case "camera":
      return {
        title: "Perte partielle de flux optique",
        description: "Décalage d'angle ou baisse de netteté sur la caméra.",
        team: "Équipe Télémétrie & Vision",
        action: "Recalibrage optique & test réseau",
      };
    default:
      return {
        title: "Incident d'infrastructure urbaine",
        description: "Anomalie opérationnelle détectée sur l'actif.",
        team: "Équipe Intervention Rapide",
        action: "Inspection sur site et remise en service",
      };
  }
}

export function createSeedIncidents(assets: Asset[]): {
  incidents: Incident[];
  observations: Observation[];
  missions: Mission[];
} {
  const seedConfigs: {
    asset_id: string;
    severity: "warning" | "critical";
    stage: IncidentStage;
    source: ObservationSource;
    source_ref: string;
    title: string;
    description: string;
  }[] = [
    {
      asset_id: "LAMP-0018",
      severity: "warning",
      stage: "analysis_priority",
      source: "sensor",
      source_ref: "SENS-LAMP-18",
      title: "Baisse de tension luminaire (42%)",
      description: "Sous-tension intermittente observée sur le carrefour central.",
    },
    {
      asset_id: "BIN-0015",
      severity: "critical",
      stage: "mission_creation",
      source: "camera",
      source_ref: "CAM-0004",
      title: "Débordement de conteneur (96%)",
      description: "Saturation détectée sur la Promenade Piétonne Centrale Est.",
    },
    {
      asset_id: "BUILD-0012",
      severity: "critical",
      stage: "intervention",
      source: "operator",
      source_ref: "OP-RHCS-01",
      title: "Surchauffe Poste Technique L",
      description: "Température transformateur élevée (94% de charge simulée).",
    },
    {
      asset_id: "BUILD-0006",
      severity: "warning",
      stage: "observation",
      source: "sensor",
      source_ref: "SMART-METER-06",
      title: "Pic électrique Tour Tertiaire F",
      description: "Charge de pointe à 82% détectée en façade tertiaire.",
    },
    {
      asset_id: "LAMP-0009",
      severity: "critical",
      stage: "identification",
      source: "camera",
      source_ref: "CAM-0001",
      title: "Panne alimentation Lampadaire 09",
      description: "Extinction nocturne constatée sur l'Avenue ALN Sud.",
    },
    {
      asset_id: "ROAD-004",
      severity: "warning",
      stage: "observation",
      source: "citizen",
      source_ref: "CIT-APP-204",
      title: "Chaussée dégradée Rue Pôle Est",
      description: "Affaissement mineur signalé près du Pôle Technologique.",
    },
    {
      asset_id: "BIN-0013",
      severity: "warning",
      stage: "incident_generated",
      source: "sensor",
      source_ref: "FILL-SENS-13",
      title: "Remplissage élevé Poubelle 13 (78%)",
      description: "Seuil d'alerte préventive atteint devant la Galerie.",
    },
  ];

  const incidents: Incident[] = [];
  const observations: Observation[] = [];
  const missions: Mission[] = [];

  seedConfigs.forEach((cfg, index) => {
    const asset = assets.find((a) => a.asset_id === cfg.asset_id);
    if (!asset) return;
    const incId = `INC-00${index + 1}`;
    const obsId = `OBS-00${index + 1}`;
    const priority: IncidentPriority =
      cfg.severity === "critical" ? "P1 - Critique" : "P2 - Élevée";
    const needsMission =
      cfg.stage === "mission_creation" || cfg.stage === "intervention";
    const misId = needsMission ? `MIS-00${missions.length + 1}` : null;
    const tpl = defaultIncidentTemplate(asset, cfg.severity);

    observations.push({
      id: obsId,
      asset_id: cfg.asset_id,
      source_type: cfg.source,
      source_ref: cfg.source_ref,
      summary: cfg.description,
      timestamp: "02/12/2026 · 14:20",
    });

    if (misId) {
      missions.push({
        id: misId,
        incident_id: incId,
        asset_id: cfg.asset_id,
        team_name: tpl.team,
        action_plan: tpl.action,
        priority,
        status: cfg.stage === "intervention" ? "in_progress" : "planned",
        created_at: "02/12/2026 · 14:35",
        completed_at: null,
      });
    }

    incidents.push({
      id: incId,
      asset_id: cfg.asset_id,
      title: cfg.title,
      description: cfg.description,
      severity: cfg.severity,
      priority,
      stage: cfg.stage,
      observation_id: obsId,
      mission_id: misId,
      created_at: "02/12/2026 · 14:20",
      resolved_at: null,
    });
  });

  return { incidents, observations, missions };
}

export const IncidentSystem = {
  generateIncident(params: {
    assets: Asset[];
    incidents: Incident[];
    observations: Observation[];
    assetId: string;
    severity: Exclude<AssetStatus, "operational">;
    sourceType?: ObservationSource;
    customTitle?: string;
  }): {
    assets: Asset[];
    incidents: Incident[];
    observations: Observation[];
    incident: Incident;
    events: DomainEvent[];
  } {
    const asset = AssetManager.getById(params.assets, params.assetId);
    if (!asset) {
      throw new Error(`Unknown asset_id: ${params.assetId}`);
    }

    const tpl = defaultIncidentTemplate(asset, params.severity);
    const seq = params.incidents.length + 1;
    const incId = `INC-${String(seq).padStart(3, "0")}`;
    const obsId = `OBS-${String(params.observations.length + 1).padStart(3, "0")}`;
    const nowTime = `${formatDateShort()} · ${formatTimeShort()}`;
    const sourceType: ObservationSource = params.sourceType ?? "operator";
    const priority: IncidentPriority =
      params.severity === "critical" ? "P1 - Critique" : "P2 - Élevée";

    const observation: Observation = {
      id: obsId,
      asset_id: asset.asset_id,
      source_type: sourceType,
      source_ref: sourceType === "camera" ? "CAM-0001" : "OP-CONSOLE",
      summary: tpl.description,
      timestamp: nowTime,
    };

    const incident: Incident = {
      id: incId,
      asset_id: asset.asset_id,
      title: params.customTitle?.trim() || tpl.title,
      description: tpl.description,
      severity: params.severity,
      priority,
      stage: "incident_generated",
      observation_id: obsId,
      mission_id: null,
      created_at: nowTime,
      resolved_at: null,
    };

    const nextIncidents = [incident, ...params.incidents];
    const nextStatus = AssetSystem.computeStatusFromIncidents(
      nextIncidents,
      asset.asset_id,
      params.severity
    );
    const nextTelemetry = AssetSystem.telemetryForStatus(asset, nextStatus);

    let nextAssets = AssetManager.withStatus(
      params.assets,
      asset.asset_id,
      nextStatus,
      nextTelemetry
    );
    nextAssets = AssetManager.appendHistory(nextAssets, asset.asset_id, {
      date: formatDateShort(),
      action: `Incident ${incId} généré`,
      detail: incident.title,
      actor: observation.source_ref,
    });

    const events = [
      eventManager.createEvent(
        "incident_generated",
        asset.asset_id,
        `${incId} (${params.severity.toUpperCase()}) sur ${asset.asset_id} — ${incident.title}`
      ),
    ];

    return {
      assets: nextAssets,
      incidents: nextIncidents,
      observations: [observation, ...params.observations],
      incident,
      events,
    };
  },

  advanceStage(params: {
    assets: Asset[];
    incidents: Incident[];
    missions: Mission[];
    incidentId: string;
  }): {
    assets: Asset[];
    incidents: Incident[];
    missions: Mission[];
    events: DomainEvent[];
  } {
    const target = params.incidents.find((i) => i.id === params.incidentId);
    if (!target || target.stage === "resolution") {
      return {
        assets: params.assets,
        incidents: params.incidents,
        missions: params.missions,
        events: [],
      };
    }

    const idx = INCIDENT_STAGES.findIndex((s) => s.key === target.stage);
    const nextStage = INCIDENT_STAGES[Math.min(idx + 1, INCIDENT_STAGES.length - 1)].key;
    if (nextStage === "resolution") {
      return this.resolveIncident(params);
    }

    const asset = AssetManager.getById(params.assets, target.asset_id);
    const events: DomainEvent[] = [];
    let nextMissions = params.missions;
    let missionId = target.mission_id;

    if (nextStage === "mission_creation" && !missionId && asset) {
      missionId = `MIS-${String(params.missions.length + 1).padStart(3, "0")}`;
      const tpl = defaultIncidentTemplate(asset, target.severity);
      const mission: Mission = {
        id: missionId,
        incident_id: target.id,
        asset_id: target.asset_id,
        team_name: tpl.team,
        action_plan: tpl.action,
        priority: target.priority,
        status: "planned",
        created_at: `${formatDateShort()} · ${formatTimeShort()}`,
        completed_at: null,
      };
      nextMissions = [mission, ...params.missions];
      events.push(
        eventManager.createEvent(
          "mission_created",
          target.asset_id,
          `${missionId} assignée à ${tpl.team}`
        )
      );
    }

    if (nextStage === "intervention" && missionId) {
      nextMissions = nextMissions.map((m) =>
        m.id === missionId ? { ...m, status: "in_progress" } : m
      );
    }

    const nextIncidents = params.incidents.map((inc) =>
      inc.id === target.id
        ? { ...inc, stage: nextStage, mission_id: missionId }
        : inc
    );

    const stageLabel =
      INCIDENT_STAGES.find((s) => s.key === nextStage)?.label ?? nextStage;
    events.push(
      eventManager.createEvent(
        "incident_stage_changed",
        target.asset_id,
        `${target.id} → ${stageLabel}`
      )
    );

    return {
      assets: params.assets,
      incidents: nextIncidents,
      missions: nextMissions,
      events,
    };
  },

  resolveIncident(params: {
    assets: Asset[];
    incidents: Incident[];
    missions: Mission[];
    incidentId: string;
  }): {
    assets: Asset[];
    incidents: Incident[];
    missions: Mission[];
    events: DomainEvent[];
  } {
    const target = params.incidents.find((i) => i.id === params.incidentId);
    if (!target || target.stage === "resolution") {
      return {
        assets: params.assets,
        incidents: params.incidents,
        missions: params.missions,
        events: [],
      };
    }

    const nowTime = `${formatDateShort()} · ${formatTimeShort()}`;
    const nextIncidents = params.incidents.map((inc) =>
      inc.id === target.id
        ? { ...inc, stage: "resolution" as const, resolved_at: nowTime }
        : inc
    );

    const nextMissions = target.mission_id
      ? params.missions.map((m) =>
          m.id === target.mission_id
            ? { ...m, status: "completed" as const, completed_at: nowTime }
            : m
        )
      : params.missions;

    const asset = AssetManager.getById(params.assets, target.asset_id);
    let nextAssets = params.assets;
    const events: DomainEvent[] = [];

    if (asset) {
      const nextStatus = AssetSystem.computeStatusFromIncidents(
        nextIncidents,
        asset.asset_id,
        "operational"
      );
      const nextTelemetry = AssetSystem.telemetryForStatus(asset, nextStatus);
      nextAssets = AssetManager.withStatus(
        nextAssets,
        asset.asset_id,
        nextStatus,
        nextTelemetry
      );
      nextAssets = AssetManager.appendHistory(nextAssets, asset.asset_id, {
        date: formatDateShort(),
        action: `Incident ${target.id} résolu`,
        detail: `Clôture : ${target.title}`,
        actor: "Équipe Maintenance",
      });

      events.push(
        eventManager.createEvent(
          "incident_resolved",
          asset.asset_id,
          `${target.id} résolu · ${asset.asset_id} → ${nextStatus.toUpperCase()}`
        )
      );
    }

    return {
      assets: nextAssets,
      incidents: nextIncidents,
      missions: nextMissions,
      events,
    };
  },
};
