import { useState } from "react";
import {
  BellRing,
  Boxes,
  CheckCircle2,
  Eye,
  Flame,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  VISION_URBAIN_MINI_PROJECTS,
  type MiniProjectCategory,
} from "../madina/visionUrbainScenes";
import { useUrbanStore } from "../store/useUrbanStore";
import { VisionUrbainSceneCanvas } from "./VisionUrbainSceneCanvas";

type HubFilter = "all" | MiniProjectCategory;

export function VisionUrbainHub() {
  const visionUrbainOpen = useUrbanStore((state) => state.visionUrbainOpen);
  const setVisionUrbainOpen = useUrbanStore((state) => state.setVisionUrbainOpen);
  const activeMiniProjectId = useUrbanStore((state) => state.activeMiniProjectId);
  const selectMiniProject = useUrbanStore((state) => state.selectMiniProject);
  const iotAlertDispatched = useUrbanStore((state) => state.iotAlertDispatched);
  const triggerIotAiAlert = useUrbanStore((state) => state.triggerIotAiAlert);

  const [globalSplitPct, setGlobalSplitPct] = useState<number | undefined>(undefined);
  const [filter, setFilter] = useState<HubFilter>("all");

  if (!visionUrbainOpen) return null;

  const visibleScenes =
    filter === "all"
      ? VISION_URBAIN_MINI_PROJECTS
      : VISION_URBAIN_MINI_PROJECTS.filter((s) => s.category === filter);

  const urbanCount = VISION_URBAIN_MINI_PROJECTS.filter((s) => s.category === "urban").length;
  const iotCount = VISION_URBAIN_MINI_PROJECTS.filter((s) => s.category === "iot").length;

  return (
    <div
      className="vu-hub-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="VisionUrbain — Mini-projets 3D"
      onClick={() => setVisionUrbainOpen(false)}
    >
      <div className="vu-hub-modal" onClick={(e) => e.stopPropagation()}>
        <header className="vu-hub-header">
          <div className="vu-hub-title-wrap">
            <span className="vu-hub-icon">
              <Boxes size={18} />
            </span>
            <div>
              <div className="vu-hub-kicker">VISIONURBAIN · MINI-PROJETS 3D</div>
              <h2 className="vu-hub-title">Sans l'idée vs Avec Madina Twin</h2>
            </div>
          </div>

          <div className="vu-hub-header-actions">
            <div className="vu-global-pills" role="group" aria-label="Mode global des scènes">
              <button
                type="button"
                className={globalSplitPct === 100 ? "active" : ""}
                onClick={() => setGlobalSplitPct(100)}
              >
                Sans l'idée
              </button>
              <button
                type="button"
                className={globalSplitPct === 50 || globalSplitPct === undefined ? "active" : ""}
                onClick={() => setGlobalSplitPct(50)}
              >
                Comparatif
              </button>
              <button
                type="button"
                className={`is-with ${globalSplitPct === 0 ? "active" : ""}`}
                onClick={() => setGlobalSplitPct(0)}
              >
                Avec Madina Twin
              </button>
            </div>

            <button
              type="button"
              className="vu-close-btn"
              onClick={() => setVisionUrbainOpen(false)}
              aria-label="Fermer VisionUrbain"
            >
              <X size={15} />
              <span>Map 3D</span>
            </button>
          </div>
        </header>

        <div className="vu-hub-subbar vu-hub-subbar-flex">
          <div className="vu-filter-tabs" role="tablist" aria-label="Catégories VisionUrbain">
            <button
              type="button"
              role="tab"
              aria-selected={filter === "all"}
              className={filter === "all" ? "active" : ""}
              onClick={() => setFilter("all")}
            >
              Tous ({VISION_URBAIN_MINI_PROJECTS.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === "urban"}
              className={filter === "urban" ? "active" : ""}
              onClick={() => setFilter("urban")}
            >
              Voirie &amp; Ville ({urbanCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === "iot"}
              className={`is-iot ${filter === "iot" ? "active" : ""}`}
              onClick={() => setFilter("iot")}
            >
              <Flame size={12} />
              <span>IoT Bâtiments &amp; Commerces ({iotCount})</span>
            </button>
          </div>
        </div>

        <div className="vu-cards-scroll">
          <div className="vu-cards-grid">
            {visibleScenes.map((scene) => {
              const isActive = activeMiniProjectId === scene.id;
              const iot = scene.iotDetails;
              const isDispatched = Boolean(iotAlertDispatched[scene.id]);

              return (
                <article
                  key={scene.id}
                  className={`vu-mini-card ${isActive ? "is-active-scene" : ""} ${
                    iot ? "is-iot-card" : ""
                  }`}
                >
                  <div className="vu-card-head">
                    <div className="vu-card-meta">
                      <span className={`vu-card-badge ${iot ? "is-iot-badge" : ""}`}>
                        {scene.badge}
                      </span>
                      <h3 className="vu-card-title">{scene.title}</h3>
                    </div>
                    <span className="vu-kpi-pill vu-kpi-impact">{scene.impactLabel}</span>
                  </div>

                  <VisionUrbainSceneCanvas
                    sceneId={scene.id}
                    initialCam={scene.cam}
                    height={250}
                    controlledSplitPct={globalSplitPct}
                    onSplitPctChange={() => {
                      if (globalSplitPct !== undefined) setGlobalSplitPct(undefined);
                    }}
                  />

                  {iot && (
                    <div className="vu-iot-telemetry-box">
                      <div className="vu-iot-loc-row">
                        <span className="vu-iot-chip">
                          <ShieldAlert size={12} />
                          <strong>{iot.sensorId}</strong> · {iot.readingLabel}
                        </span>
                        <span className="vu-iot-loc-pill">
                          {iot.floor} · {iot.unitNumber}
                        </span>
                      </div>
                      <div className="vu-iot-actor-chips">
                        {iot.aiDispatches.map((d) => (
                          <span key={d.actor} className="mpmc-iot-actor-pill">
                            {d.actor}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        className={`vu-iot-alert-btn ${isDispatched ? "sent" : ""}`}
                        onClick={() => triggerIotAiAlert(scene.id)}
                      >
                        {isDispatched ? <CheckCircle2 size={13} /> : <BellRing size={13} />}
                        <span>
                          {isDispatched
                            ? "Alerte IA envoyée (Pompiers · Police · Syndic · Citoyens)"
                            : "Simuler alerte IA (Pompiers · Police · Citoyens)"}
                        </span>
                      </button>
                    </div>
                  )}

                  <div className="vu-card-compare-notes">
                    <div className="vu-note vu-note-before">
                      <strong>Sans l'idée</strong>
                      <p>{scene.withoutBullets.join(" · ")}</p>
                    </div>
                    <div className="vu-note vu-note-after">
                      <strong>Avec Madina Twin</strong>
                      <p>{scene.withBullets.join(" · ")}</p>
                    </div>
                  </div>

                  <div className="vu-card-actions">
                    <button
                      type="button"
                      className="vu-map-btn"
                      onClick={() =>
                        selectMiniProject(scene.id, { mode: "split", closeDrawer: true })
                      }
                    >
                      <Eye size={14} />
                      <span>Voir dans la Map 3D</span>
                    </button>
                    <button
                      type="button"
                      className="vu-map-btn-secondary"
                      onClick={() =>
                        selectMiniProject(scene.id, { mode: "optimized", closeDrawer: true })
                      }
                    >
                      Avec Madina Twin
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
