import { useState } from "react";
import { ArrowRight, CheckCircle2, PlusCircle, Radio } from "lucide-react";
import { INCIDENT_STAGES } from "../entities/Incident";
import { useUrbanStore } from "../store/useUrbanStore";
import { MonitoringSystem } from "../systems/MonitoringSystem";

export function IncidentPanel() {
  const assets = useUrbanStore((state) => state.assets);
  const incidents = useUrbanStore((state) => state.incidents);
  const observations = useUrbanStore((state) => state.observations);
  const missions = useUrbanStore((state) => state.missions);
  const events = useUrbanStore((state) => state.events);
  const selectedAssetId = useUrbanStore((state) => state.selectedAssetId);
  const selectAsset = useUrbanStore((state) => state.selectAsset);
  const generateIncident = useUrbanStore((state) => state.generateIncident);
  const advanceIncident = useUrbanStore((state) => state.advanceIncident);
  const resolveIncident = useUrbanStore((state) => state.resolveIncident);

  const [severity, setSeverity] = useState<"warning" | "critical">("warning");

  const summary = MonitoringSystem.getSummary(assets, incidents, missions);
  const openIncidents = incidents.filter((i) => i.stage !== "resolution");
  const targetAssetId = selectedAssetId ?? "LAMP-0018";

  return (
    <div className="tab-pane">
      {/* Live KPIs */}
      <div className="kpi-strip">
        <div className="kpi-box">
          <span className="kpi-num">{summary.openIncidentsCount}</span>
          <span className="kpi-lbl">Ouverts</span>
        </div>
        <div className="kpi-box">
          <span className="kpi-num kpi-accent">{summary.criticalCount}</span>
          <span className="kpi-lbl">Critiques</span>
        </div>
        <div className="kpi-box">
          <span className="kpi-num">{summary.activeMissionsCount}</span>
          <span className="kpi-lbl">Missions</span>
        </div>
      </div>

      {/* Incident Generator */}
      <div className="generator-bar">
        <div className="generator-target">
          Cible : <strong>{targetAssetId}</strong>
        </div>
        <div className="generator-controls">
          <select
            className="severity-select"
            aria-label="Gravité"
            value={severity}
            onChange={(e) =>
              setSeverity(e.target.value as "warning" | "critical")
            }
          >
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>
          <button
            type="button"
            className="btn-burgundy-sm"
            onClick={() =>
              generateIncident({
                assetId: targetAssetId,
                severity,
                sourceType: "camera",
              })
            }
          >
            <PlusCircle size={13} />
            <span>Déclencher</span>
          </button>
        </div>
      </div>

      {/* Active Incidents Lifecycle List */}
      <div className="incident-list">
        {openIncidents.length === 0 ? (
          <div className="inspector-empty">
            Aucun incident ouvert. Sélectionne un équipement et clique sur
            « Déclencher ».
          </div>
        ) : (
          openIncidents.map((inc) => {
            const stageIdx = INCIDENT_STAGES.findIndex(
              (s) => s.key === inc.stage
            );
            const stageInfo = INCIDENT_STAGES[stageIdx];
            const obs = observations.find((o) => o.id === inc.observation_id);
            const mission = missions.find((m) => m.id === inc.mission_id);

            return (
              <div key={inc.id} className="incident-card">
                <div className="incident-top">
                  <button
                    type="button"
                    className="incident-asset-link"
                    onClick={() => selectAsset(inc.asset_id)}
                  >
                    {inc.id} · {inc.asset_id}
                  </button>
                  <span className={`status-pill status-${inc.severity}`}>
                    {inc.severity}
                  </span>
                </div>

                <div className="incident-title">{inc.title}</div>

                {/* 7-stage lifecycle progress bar */}
                <div className="lifecycle-bar" aria-label="Cycle de vie">
                  {INCIDENT_STAGES.map((st, idx) => (
                    <span
                      key={st.key}
                      title={st.label}
                      className={`life-step ${
                        idx < stageIdx
                          ? "done"
                          : idx === stageIdx
                            ? "current"
                            : ""
                      }`}
                    />
                  ))}
                </div>

                <div className="incident-meta">
                  <span>
                    Étape {stageIdx + 1}/7 : <strong>{stageInfo?.label}</strong>
                  </span>
                  {obs && (
                    <span>
                      Obs : {obs.source_ref} ({obs.source_type})
                    </span>
                  )}
                  {mission && (
                    <span>
                      Mission : {mission.id} · {mission.team_name}
                    </span>
                  )}
                </div>

                <div className="incident-actions">
                  <button
                    type="button"
                    className="btn-charcoal-sm"
                    onClick={() => advanceIncident(inc.id)}
                  >
                    <span>Étape suivante</span>
                    <ArrowRight size={12} />
                  </button>
                  <button
                    type="button"
                    className="btn-burgundy-outline"
                    onClick={() => resolveIncident(inc.id)}
                  >
                    <CheckCircle2 size={12} />
                    <span>Clôturer</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Live Event Stream */}
      <div className="event-stream">
        <div className="event-stream-head">
          <Radio size={12} />
          <span>FLUX D'ÉVÉNEMENTS TEMPS RÉEL</span>
        </div>
        {events.slice(0, 4).map((evt) => (
          <div key={evt.id} className="event-row">
            <span className="event-time">{evt.timestamp}</span>
            <span className="event-msg">{evt.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
