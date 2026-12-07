import { useEffect, useRef } from "react";
import {
  AlertTriangle,
  Boxes,
  Brain,
  CheckCircle2,
  Map,
  Play,
  RotateCcw,
  Smartphone,
  X,
} from "lucide-react";
import { AssetManager } from "./core/AssetManager";
import { CameraControlsBar } from "./controls/CameraControlsBar";
import { BAB_EZZOUAR_PERIMETER } from "./geospatial/GeoReference";
import { UI_STRINGS } from "./madina/i18n";
import type { SceneCompareMode, UiLang, VisionUrbainRole } from "./madina/types";
import CityScene from "./scene/CityScene";
import { useUrbanStore } from "./store/useUrbanStore";
import { AssetInspector } from "./ui/AssetInspector";
import { AssetListPanel } from "./ui/AssetListPanel";
import { CitizenServicePanel } from "./ui/CitizenServicePanel";
import { CityLayers } from "./ui/CityLayers";
import { CompareOverlay } from "./ui/CompareOverlay";
import { DecisionIntelligencePanel } from "./ui/DecisionIntelligencePanel";
import { FieldUpdatePanel } from "./ui/FieldUpdatePanel";
import { MadinaTwinPanel } from "./ui/MadinaTwinPanel";
import { MapSearchBar } from "./ui/MapSearchBar";
import { MapsDirectWidget } from "./ui/MapsDirectWidget";
import {
  ActiveMiniProjectMapCard,
  TopMiniProjectsSwitcher,
} from "./ui/MiniProjectMapBar";
import { VisionUrbainHub } from "./ui/VisionUrbainHub";
import { AiWorkspaceModal } from "./ui/AiWorkspaceModal";
import {
  MobileAppPrototypeDock,
  MobileAppPrototypeModal,
} from "./ui/MobileAppPrototype";
import {
  initPlatformMobileSync,
  isPendingVerification,
  useMobilePrototypeStore,
} from "./madina/mobilePrototypeStore";
import { VISION_URBAIN_MINI_PROJECTS } from "./madina/visionUrbainScenes";
import "./App.css";

function App() {
  const assets = useUrbanStore((state) => state.assets);
  const problems = useUrbanStore((state) => state.problems);
  const citizenReports = useUrbanStore((state) => state.citizenReports);
  const selectedAssetId = useUrbanStore((state) => state.selectedAssetId);
  const selectAsset = useUrbanStore((state) => state.selectAsset);
  const selectProblem = useUrbanStore((state) => state.selectProblem);
  const activeTab = useUrbanStore((state) => state.activeTab);
  const setActiveTab = useUrbanStore((state) => state.setActiveTab);
  const setCameraPreset = useUrbanStore((state) => state.setCameraPreset);
  const renderMode = useUrbanStore((state) => state.renderMode);
  const setRenderMode = useUrbanStore((state) => state.setRenderMode);
  const uiLang = useUrbanStore((state) => state.uiLang);
  const setUiLang = useUrbanStore((state) => state.setUiLang);
  const sceneCompareMode = useUrbanStore((state) => state.sceneCompareMode);
  const setSceneCompareMode = useUrbanStore((state) => state.setSceneCompareMode);
  const startDemo = useUrbanStore((state) => state.startDemo);
  const mapsDirectOpen = useUrbanStore((state) => state.mapsDirectOpen);
  const setMapsDirectOpen = useUrbanStore((state) => state.setMapsDirectOpen);
  const visionUrbainOpen = useUrbanStore((state) => state.visionUrbainOpen);
  const setVisionUrbainOpen = useUrbanStore((state) => state.setVisionUrbainOpen);
  const aiPageOpen = useUrbanStore((state) => state.aiPageOpen);
  const setAiPageOpen = useUrbanStore((state) => state.setAiPageOpen);
  const setAiFocusedReportId = useUrbanStore(
    (state) => state.setAiFocusedReportId
  );
  const mobileAppOpen = useUrbanStore((state) => state.mobileAppOpen);
  const setMobileAppOpen = useUrbanStore((state) => state.setMobileAppOpen);
  const activeMiniProjectId = useUrbanStore((state) => state.activeMiniProjectId);
  const selectMiniProject = useUrbanStore((state) => state.selectMiniProject);
  const gpsVerificationStatus = useUrbanStore(
    (state) => state.gpsVerificationStatus
  );
  const clearGpsStatus = useUrbanStore((state) => state.clearGpsStatus);
  const activeUserRole = useUrbanStore((state) => state.activeUserRole);
  const setActiveUserRole = useUrbanStore((state) => state.setActiveUserRole);
  const mobileReports = useMobilePrototypeStore((state) => state.reports);
  const mobilePendingCount = mobileReports.filter(isPendingVerification).length;

  useEffect(() => {
    initPlatformMobileSync();
  }, []);

  useEffect(() => {
    document.documentElement.lang = uiLang;
    document.title =
      uiLang === "ar"
        ? "توأم المدينة — التوأم الرقمي لباب الزوار"
        : uiLang === "en"
          ? "Madina Twin — 3D Georeferenced Digital Twin"
          : "Madina Twin — Jumeau Numérique 3D · Bab Ezzouar";
  }, [uiLang]);

  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const t = UI_STRINGS[uiLang];

  const selectedAsset = AssetManager.getById(assets, selectedAssetId);
  const openProblemsCount = problems.filter((p) => !p.resolved).length;
  const aiPendingReports = citizenReports.filter(
    (r) =>
      r.status === "En vérification" ||
      r.status === "Reçu" ||
      r.aiVerificationNote?.includes("استلام الذكاء")
  );
  const latestAiPendingReport = aiPendingReports[0];
  const isTerrainSubTab =
    activeTab === "layers" || activeTab === "updates" || activeTab === "registry";

  return (
    <main className="app" dir={uiLang === "ar" ? "rtl" : "ltr"}>
      <div className="ambient-glow" aria-hidden="true" />

      <header className="topbar-shell">
        <div className="topbar">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 128 128" width="20" height="20" fill="none">
                <line x1="62" y1="40" x2="34" y2="88" stroke="#7F1027" strokeWidth="17" strokeLinecap="round" />
                <line x1="62" y1="32" x2="34" y2="80" stroke="#E11D48" strokeWidth="17" strokeLinecap="round" />
                <line x1="63" y1="31" x2="97" y2="93" stroke="#16191F" strokeWidth="21" strokeLinecap="round" />
                <line x1="64" y1="39" x2="97" y2="100" stroke="#7F1027" strokeWidth="17" strokeLinecap="round" />
                <line x1="64" y1="31" x2="97" y2="92" stroke="#F43F5E" strokeWidth="17" strokeLinecap="round" />
                <circle cx="60" cy="84" r="11" stroke="#7F1027" strokeWidth="5.5" />
                <circle cx="60" cy="80" r="11" stroke="#F43F5E" strokeWidth="5.5" />
                <circle cx="60" cy="80" r="3.2" fill="#F43F5E" />
              </svg>
            </span>
            <div className="brand-text">
              <strong className="brand-name">{t.brandName}</strong>
              <span className="brand-sub">
                {BAB_EZZOUAR_PERIMETER.commune.name} · Wilaya {BAB_EZZOUAR_PERIMETER.wilaya.code}
              </span>
            </div>
          </div>

          <nav className="top-nav" aria-label="Mode d'affichage 3D">
            <div className="mode-pills" role="group" aria-label="Mode de comparaison">
              {(["reality", "split", "optimized"] as SceneCompareMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`nav-pill-btn ${sceneCompareMode === mode ? "active" : ""}`}
                  onClick={() => setSceneCompareMode(mode)}
                >
                  {mode === "reality"
                    ? activeMiniProjectId
                      ? "Sans l'idée"
                      : t.reality
                    : mode === "split"
                      ? t.split
                      : activeMiniProjectId
                        ? "Avec Madina Twin"
                        : t.optimized}
                </button>
              ))}
            </div>
          </nav>

          <div className="topbar-actions">
            <select
              className="role-select"
              aria-label="Rôle VisionUrbain"
              value={activeUserRole}
              onChange={(e) => setActiveUserRole(e.target.value as VisionUrbainRole)}
            >
              <option value="municipality_admin">Admin Commune</option>
              <option value="department_manager">Chef de Service</option>
              <option value="field_operator">Opérateur Terrain</option>
              <option value="citizen">Citoyen</option>
              <option value="building_manager">Gest. Bâtiment</option>
              <option value="super_admin">Super Admin</option>
            </select>

            <button
              type="button"
              className={`cta-pill ${visionUrbainOpen || activeMiniProjectId ? "cta-demo" : "cta-vision-btn"}`}
              onClick={() => setVisionUrbainOpen(!visionUrbainOpen)}
            >
              <Boxes size={13} />
              <span>VisionUrbain</span>
              <span className="vision-count-badge">{VISION_URBAIN_MINI_PROJECTS.length}</span>
            </button>

            <button
              type="button"
              className={`cta-pill ${aiPageOpen ? "cta-demo" : "cta-ai-btn"}`}
              onClick={() => setAiPageOpen(!aiPageOpen)}
              title="Voir et visualiser les demandes déjà envoyées et reçues par l'IA"
            >
              <Brain size={13} />
              <span>Page IA</span>
              {aiPendingReports.length > 0 && (
                <span className="vision-count-badge">{aiPendingReports.length}</span>
              )}
            </button>

            <button
              type="button"
              className={`cta-pill ${mapsDirectOpen ? "cta-demo" : "cta-maps-btn"}`}
              onClick={() => setMapsDirectOpen(!mapsDirectOpen)}
            >
              <Map size={13} />
              <span>Maps</span>
            </button>

            <button
              type="button"
              className={`cta-pill ${mobileAppOpen ? "cta-demo" : "cta-mobile-btn"}`}
              onClick={() => setMobileAppOpen(!mobileAppOpen)}
              title="Ouvrir l'application mobile citoyenne & espace employé connectée à la carte 3D"
            >
              <Smartphone size={13} />
              <span>App Mobile</span>
              {mobilePendingCount > 0 && (
                <span className="mobile-count-badge">{mobilePendingCount}</span>
              )}
            </button>

            <div className="lang-pills" role="group" aria-label="Langue">
              {(["fr", "ar", "en"] as UiLang[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  className={`lang-btn ${uiLang === lang ? "active" : ""}`}
                  onClick={() => setUiLang(lang)}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="cta-pill cta-demo"
              title="Lancer la visite guidée"
              onClick={() => startDemo()}
            >
              <Play size={12} />
              <span>Démo</span>
            </button>

            <button
              type="button"
              className="cta-pill"
              onClick={() => {
                selectMiniProject(null);
                setVisionUrbainOpen(false);
                setAiPageOpen(false);
                setMobileAppOpen(false);
                selectAsset(null);
                selectProblem(null);
                clearGpsStatus();
                setSceneCompareMode("reality");
                setCameraPreset("perspective");
                if (renderMode !== "solid") setRenderMode("solid");
              }}
            >
              <RotateCcw size={13} />
              <span>{t.resetBtn}</span>
            </button>
          </div>
        </div>
      </header>

      <section className="workspace">
        <div className="city-stage">
          <div className="stage-hud-top">
            <div className="fig-tag">
              <span className="fig-id">BRIQUE 1+2</span>
              <span className="fig-sep fig-tag-detail">|</span>
              <span className="fig-tag-detail">
                {BAB_EZZOUAR_PERIMETER.commune.name} · Daïra {BAB_EZZOUAR_PERIMETER.daira.name}
              </span>
            </div>

            <MapSearchBar />

            <div className="stage-status-chip">
              <span className="pulse-dot" />
              <span>
                {openProblemsCount} PROBLÈMES VÉRIFIÉS · CARTE SANS TRAFIC
              </span>
            </div>

            {latestAiPendingReport && (
              <button
                type="button"
                className="stage-status-chip"
                style={{
                  cursor: "pointer",
                  border: "1px solid rgba(52, 211, 153, 0.55)",
                  background: "rgba(6, 78, 59, 0.84)",
                  color: "#d1fae5",
                }}
                onClick={() => {
                  setAiFocusedReportId(latestAiPendingReport.id);
                  setAiPageOpen(true);
                }}
                title="Voir cette demande reçue dans Page IA"
              >
                <Brain size={12} />
                <span>Reçue IA : {latestAiPendingReport.id}</span>
              </button>
            )}
          </div>

          <TopMiniProjectsSwitcher />

          <div className="city-canvas-wrap" ref={canvasWrapRef} dir="ltr">
            <CityScene onSelectId={(id) => selectAsset(id)} />
            <CompareOverlay containerRef={canvasWrapRef} />
            <ActiveMiniProjectMapCard />
            <MobileAppPrototypeDock />

            {/* AI Geofence Alert Toast on 3D Stage */}
            {gpsVerificationStatus && (
              <div
                className={`gps-stage-alert ${
                  gpsVerificationStatus.valid ? "valid" : "rejected"
                }`}
                role="alert"
              >
                {gpsVerificationStatus.valid ? (
                  <CheckCircle2 size={15} />
                ) : (
                  <AlertTriangle size={15} />
                )}
                <span>{gpsVerificationStatus.message}</span>
                <button
                  type="button"
                  className="gps-alert-close"
                  aria-label="Fermer"
                  onClick={() => clearGpsStatus()}
                >
                  <X size={13} />
                </button>
              </div>
            )}

            {/* Floating Docked Maps Direct Panel */}
            {mapsDirectOpen && (
              <div className="maps-floating-panel">
                <div className="maps-floating-head">
                  <div className="maps-floating-title">
                    <Map size={14} />
                    <strong>Maps Direct · Contrôle AI Bab Ezzouar</strong>
                  </div>
                  <button
                    type="button"
                    className="inspector-close-btn"
                    aria-label="Fermer Maps Direct"
                    onClick={() => setMapsDirectOpen(false)}
                  >
                    ×
                  </button>
                </div>
                <MapsDirectWidget />
              </div>
            )}
          </div>

          <div className="stage-hud-bottom">
            <div className="orbit-hint">
              {t.orbitHint} · WGS84 (36.7200°N, 3.1882°E)
            </div>
            <CameraControlsBar />
          </div>
        </div>

        <aside className="side-panel">
          <AssetInspector asset={selectedAsset} />

          <section className="spec-card tabs-card">
            <div className="panel-tabs panel-tabs-5" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "madina"}
                className={`panel-tab ${activeTab === "madina" ? "active" : ""}`}
                onClick={() => setActiveTab("madina")}
              >
                Jumeau 3D
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "citizen"}
                className={`panel-tab ${activeTab === "citizen" ? "active" : ""}`}
                onClick={() => setActiveTab("citizen")}
              >
                Citoyen ({citizenReports.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "impact"}
                className={`panel-tab ${activeTab === "impact" ? "active" : ""}`}
                onClick={() => setActiveTab("impact")}
              >
                IA &amp; Impact
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "maps"}
                className={`panel-tab ${activeTab === "maps" ? "active" : ""}`}
                onClick={() => setActiveTab("maps")}
              >
                Maps
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isTerrainSubTab}
                className={`panel-tab ${isTerrainSubTab ? "active" : ""}`}
                onClick={() => {
                  if (!isTerrainSubTab) setActiveTab("layers");
                }}
              >
                Terrain
              </button>
            </div>

            {isTerrainSubTab && (
              <div
                className="sub-tabs"
                role="tablist"
                aria-label="Outils terrain"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "layers"}
                  className={`sub-tab ${activeTab === "layers" ? "active" : ""}`}
                  onClick={() => setActiveTab("layers")}
                >
                  Calques
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "updates"}
                  className={`sub-tab ${activeTab === "updates" ? "active" : ""}`}
                  onClick={() => setActiveTab("updates")}
                >
                  Relevés
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "registry"}
                  className={`sub-tab ${activeTab === "registry" ? "active" : ""}`}
                  onClick={() => setActiveTab("registry")}
                >
                  Registre ({assets.length})
                </button>
              </div>
            )}

            <div className="tab-scroll-body">
              {activeTab === "madina" && <MadinaTwinPanel />}
              {activeTab === "citizen" && <CitizenServicePanel />}
              {activeTab === "impact" && <DecisionIntelligencePanel />}
              {activeTab === "maps" && (
                <div className="tab-pane">
                  <MapsDirectWidget />
                </div>
              )}
              {activeTab === "layers" && <CityLayers />}
              {activeTab === "updates" && <FieldUpdatePanel />}
              {activeTab === "registry" && <AssetListPanel />}
            </div>
          </section>
        </aside>
      </section>

      <VisionUrbainHub />
      <AiWorkspaceModal />
      <MobileAppPrototypeModal />
    </main>
  );
}

export default App;
