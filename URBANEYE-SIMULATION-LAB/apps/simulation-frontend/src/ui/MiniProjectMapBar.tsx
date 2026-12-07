import { useState } from "react";
import {
  BellRing,
  Boxes,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flame,
  Globe2,
  ShieldAlert,
  X,
} from "lucide-react";
import { VISION_URBAIN_MINI_PROJECTS } from "../madina/visionUrbainScenes";
import { useUrbanStore } from "../store/useUrbanStore";
import { VisionUrbainSceneCanvas } from "./VisionUrbainSceneCanvas";

const COMPACT_LABELS: Record<string, string> = {
  ex1: "1 · École",
  ex2: "2 · Dos-d'âne",
  ex3: "3 · Nids",
  ex4: "4 · Bacs",
  ex5: "5 · PMR",
  iot1: "6 · Gaz/Feu",
  iot2: "7 · Eau",
  iot3: "8 · Magasin",
};

/**
 * Single-row compact switcher bar at the top of the 3D stage to jump
 * between the 8 VisionUrbain examples without covering the 3D map.
 */
export function TopMiniProjectsSwitcher() {
  const activeMiniProjectId = useUrbanStore((state) => state.activeMiniProjectId);
  const selectMiniProject = useUrbanStore((state) => state.selectMiniProject);
  const setVisionUrbainOpen = useUrbanStore((state) => state.setVisionUrbainOpen);

  return (
    <div className="stage-scene-switcher" role="navigation" aria-label="Scènes 3D VisionUrbain">
      <div className="stage-scene-rail">
        <button
          type="button"
          className={`scene-chip ${activeMiniProjectId === null ? "active" : ""}`}
          onClick={() => selectMiniProject(null)}
          title="Vue globale de Bab Ezzouar"
        >
          <Globe2 size={11} />
          <span>Carte</span>
        </button>

        {VISION_URBAIN_MINI_PROJECTS.map((scene) => {
          const active = activeMiniProjectId === scene.id;
          const isIot = scene.category === "iot";
          return (
            <button
              key={scene.id}
              type="button"
              className={`scene-chip ${isIot ? "scene-chip-iot" : ""} ${active ? "active" : ""}`}
              onClick={() => selectMiniProject(scene.id)}
              title={scene.title}
            >
              {isIot && <Flame size={10} />}
              <span>{COMPACT_LABELS[scene.id] ?? scene.shortLabel}</span>
            </button>
          );
        })}

        <button
          type="button"
          className="scene-chip scene-chip-hub"
          onClick={() => setVisionUrbainOpen(true)}
          title="Ouvrir la galerie des mini-projets VisionUrbain"
        >
          <Boxes size={11} />
          <span>Galerie ({VISION_URBAIN_MINI_PROJECTS.length})</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Ultra-compact, uncluttered floating "petite carte" anchored on the 3D map
 * when a VisionUrbain mini-project is active.
 */
export function ActiveMiniProjectMapCard() {
  const [showMiniCanvas, setShowMiniCanvas] = useState(false);

  const activeMiniProjectId = useUrbanStore((state) => state.activeMiniProjectId);
  const selectMiniProject = useUrbanStore((state) => state.selectMiniProject);
  const sceneCompareMode = useUrbanStore((state) => state.sceneCompareMode);
  const setSceneCompareMode = useUrbanStore((state) => state.setSceneCompareMode);
  const splitRatio = useUrbanStore((state) => state.splitRatio);
  const setSplitRatio = useUrbanStore((state) => state.setSplitRatio);
  const setVisionUrbainOpen = useUrbanStore((state) => state.setVisionUrbainOpen);
  const iotAlertDispatched = useUrbanStore((state) => state.iotAlertDispatched);
  const triggerIotAiAlert = useUrbanStore((state) => state.triggerIotAiAlert);

  if (!activeMiniProjectId) return null;

  const idx = VISION_URBAIN_MINI_PROJECTS.findIndex((s) => s.id === activeMiniProjectId);
  if (idx < 0) return null;

  const scene = VISION_URBAIN_MINI_PROJECTS[idx];
  const iot = scene.iotDetails;
  const isDispatched = Boolean(iotAlertDispatched[scene.id]);
  const prevScene =
    VISION_URBAIN_MINI_PROJECTS[
      (idx - 1 + VISION_URBAIN_MINI_PROJECTS.length) % VISION_URBAIN_MINI_PROJECTS.length
    ];
  const nextScene =
    VISION_URBAIN_MINI_PROJECTS[(idx + 1) % VISION_URBAIN_MINI_PROJECTS.length];

  return (
    <aside className="mini-project-map-card" aria-label={scene.title}>
      <div className="mpmc-head">
        <div className="mpmc-head-left">
          <span className="mpmc-badge">
            {idx + 1}/{VISION_URBAIN_MINI_PROJECTS.length} · {scene.impactLabel}
          </span>
          <strong className="mpmc-title">{scene.title}</strong>
        </div>
        <button
          type="button"
          className="mpmc-close"
          aria-label="Fermer la carte mini-projet"
          onClick={() => selectMiniProject(null)}
        >
          <X size={13} />
        </button>
      </div>

      {iot && (
        <div className="mpmc-iot-box">
          <div className="mpmc-iot-loc">
            <span>
              <ShieldAlert size={11} /> {iot.sensorId}
            </span>
            <span className="mpmc-iot-floor">
              {iot.floor} · {iot.unitNumber}
            </span>
          </div>
          <button
            type="button"
            className={`vu-iot-alert-btn ${isDispatched ? "sent" : ""}`}
            onClick={() => triggerIotAiAlert(scene.id)}
          >
            {isDispatched ? <CheckCircle2 size={12} /> : <BellRing size={12} />}
            <span>
              {isDispatched
                ? "Pompiers, Police, Syndic & Citoyens alertés"
                : "Alerte IA : Pompiers · Police · Citoyens"}
            </span>
          </button>
        </div>
      )}

      <div className="mpmc-summary-lines">
        <div className="mpmc-line before">
          <strong>Sans</strong>
          <span>{scene.withoutBullets.slice(0, 2).join(" · ")}</span>
        </div>
        <div className="mpmc-line after">
          <strong>Avec</strong>
          <span>{scene.withBullets.slice(0, 2).join(" · ")}</span>
        </div>
      </div>

      {showMiniCanvas && (
        <div className="mpmc-mini-canvas-wrap">
          <VisionUrbainSceneCanvas
            sceneId={scene.id}
            initialCam={scene.cam}
            height={155}
            controlledSplitPct={
              sceneCompareMode === "reality"
                ? 100
                : sceneCompareMode === "optimized"
                  ? 0
                  : Math.round(splitRatio * 100)
            }
            onSplitPctChange={(pct) => {
              if (pct >= 99) setSceneCompareMode("reality");
              else if (pct <= 1) setSceneCompareMode("optimized");
              else {
                setSceneCompareMode("split");
                setSplitRatio(pct / 100);
              }
            }}
          />
        </div>
      )}

      <div className="mpmc-footer">
        <button
          type="button"
          className="mpmc-icon-btn"
          title={prevScene.title}
          onClick={() => selectMiniProject(prevScene.id)}
        >
          <ChevronLeft size={14} />
        </button>

        <button
          type="button"
          className="mpmc-toggle-3d"
          onClick={() => setShowMiniCanvas((v) => !v)}
        >
          {showMiniCanvas ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
          <span>{showMiniCanvas ? "Masquer 3D" : "Mini 3D"}</span>
        </button>

        <button
          type="button"
          className="mpmc-hub-btn"
          onClick={() => setVisionUrbainOpen(true)}
        >
          <Boxes size={12} />
          <span>Cartes ({VISION_URBAIN_MINI_PROJECTS.length})</span>
        </button>

        <button
          type="button"
          className="mpmc-icon-btn"
          title={nextScene.title}
          onClick={() => selectMiniProject(nextScene.id)}
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </aside>
  );
}
