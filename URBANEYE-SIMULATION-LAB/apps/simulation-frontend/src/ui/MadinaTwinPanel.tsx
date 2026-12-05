import { Compass, MapPin, ShieldCheck } from "lucide-react";
import {
  BAB_EZZOUAR_PERIMETER,
  formatLatLng,
  type AdministrativeLevel,
} from "../geospatial/GeoReference";
import { optimizeUrbanFixes } from "../madina/OptimizationEngine";
import { useUrbanStore } from "../store/useUrbanStore";

const ADMIN_SCOPES: { id: AdministrativeLevel; label: string; detail: string }[] = [
  {
    id: "commune",
    label: "Commune",
    detail: `${BAB_EZZOUAR_PERIMETER.commune.name} (${BAB_EZZOUAR_PERIMETER.commune.code})`,
  },
  {
    id: "daira",
    label: "Daïra",
    detail: `${BAB_EZZOUAR_PERIMETER.daira.name} (${BAB_EZZOUAR_PERIMETER.daira.code})`,
  },
  {
    id: "wilaya",
    label: "Wilaya",
    detail: `${BAB_EZZOUAR_PERIMETER.wilaya.name} (${BAB_EZZOUAR_PERIMETER.wilaya.code})`,
  },
];

export function MadinaTwinPanel() {
  const assets = useUrbanStore((state) => state.assets);
  const problems = useUrbanStore((state) => state.problems);
  const activeAdminScope = useUrbanStore((state) => state.activeAdminScope);
  const setActiveAdminScope = useUrbanStore((state) => state.setActiveAdminScope);
  const selectedProblemId = useUrbanStore((state) => state.selectedProblemId);
  const selectProblem = useUrbanStore((state) => state.selectProblem);
  const setCameraPreset = useUrbanStore((state) => state.setCameraPreset);
  const selectAsset = useUrbanStore((state) => state.selectAsset);
  const goToGpsDirect = useUrbanStore((state) => state.goToGpsDirect);

  const buildings = assets.filter((a) => a.asset_type === "building");
  const roadsCount = assets.filter((a) => a.asset_type === "road_segment").length;
  const intersectionsCount = assets.filter((a) => a.asset_type === "intersection").length;
  const rankedPlan = optimizeUrbanFixes(problems, 3200);
  const verifiedOpen = problems.filter((p) => !p.resolved).length;

  return (
    <div className="tab-pane">
      {/* Brique 1: Administrative Perimeter */}
      <div className="intel-card">
        <div className="intel-head">
          <Compass size={12} />
          <span>PÉRIMÈTRE ADMINISTRATIF ACTIF</span>
          <span className="est-pill">BRIQUE 1</span>
        </div>

        <div className="scope-pills" role="group" aria-label="Niveau administratif">
          {ADMIN_SCOPES.map((scope) => (
            <button
              key={scope.id}
              type="button"
              className={`scope-pill ${activeAdminScope === scope.id ? "active" : ""}`}
              onClick={() => setActiveAdminScope(scope.id)}
            >
              <strong>{scope.label}</strong>
              <span>{scope.detail}</span>
            </button>
          ))}
        </div>

        <div className="impact-table">
          <div className="impact-row">
            <span>Secteur actif</span>
            <strong>{BAB_EZZOUAR_PERIMETER.sectorName}</strong>
          </div>
          <div className="impact-row">
            <span>Référentiel (CRS)</span>
            <strong>{BAB_EZZOUAR_PERIMETER.crs}</strong>
          </div>
          <div className="impact-row">
            <span>Origine géodésique</span>
            <button
              type="button"
              className="gps-link-btn"
              title="Aller directement au centre GPS de Bab Ezzouar"
              onClick={() =>
                goToGpsDirect(
                  BAB_EZZOUAR_PERIMETER.originWgs84.lat,
                  BAB_EZZOUAR_PERIMETER.originWgs84.lng,
                  "Origine Bab Ezzouar"
                )
              }
            >
              <MapPin size={11} />
              <span>
                {formatLatLng(
                  BAB_EZZOUAR_PERIMETER.originWgs84.lat,
                  BAB_EZZOUAR_PERIMETER.originWgs84.lng
                )}
              </span>
            </button>
          </div>
          <div className="impact-row">
            <span>Emprise périmètre</span>
            <strong>600 × 600 m ({BAB_EZZOUAR_PERIMETER.areaKm2} km²)</strong>
          </div>
          <div className="impact-row">
            <span>Objets géoréférencés</span>
            <strong>
              {buildings.length} bât. · {roadsCount} axes · {intersectionsCount} carrefours
            </strong>
          </div>
        </div>
      </div>

      {/* Verified Problems Georeferenced List */}
      <div className="intel-card">
        <div className="intel-head">
          <MapPin size={12} />
          <span>
            PROBLÈMES VÉRIFIÉS ({verifiedOpen} actifs / {problems.length})
          </span>
          {selectedProblemId && (
            <button
              type="button"
              className="mini-btn"
              onClick={() => {
                selectProblem(null);
                selectAsset(null);
                setCameraPreset("perspective");
              }}
            >
              Vue globale
            </button>
          )}
        </div>

        <div className="micro-note">
          <ShieldCheck size={11} className="micro-note-inline-icon" />
          Chaque signalement est vérifié, géolocalisé (WGS84) et affiché sur la carte 3D complète (sans véhicules ni foule).
        </div>

        <div className="plan-list plan-list-scroll">
          {rankedPlan.map((item) => {
            const p = item.problem;
            const isSelected = selectedProblemId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                className={`plan-row ${isSelected ? "selected" : ""}`}
                onClick={() => selectProblem(p.id, true)}
              >
                <span className="plan-rank">
                  {p.resolved ? "OK" : `#${item.rank}`}
                </span>
                <div className="plan-main">
                  <strong>
                    {p.id} · {p.title}
                  </strong>
                  <span>
                    {p.zone} ·{" "}
                    <span
                      role="button"
                      tabIndex={0}
                      className="gps-inline-link"
                      title="Aller directement au GPS"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        const lat = p.lat ?? 36.7222;
                        const lng = p.lng ?? 3.1856;
                        goToGpsDirect(lat, lng, p.title);
                      }}
                      onKeyDown={(ev) => {
                        if (ev.key === "Enter" || ev.key === " ") {
                          ev.stopPropagation();
                          const lat = p.lat ?? 36.7222;
                          const lng = p.lng ?? 3.1856;
                          goToGpsDirect(lat, lng, p.title);
                        }
                      }}
                    >
                      {p.lat !== undefined && p.lng !== undefined
                        ? formatLatLng(p.lat, p.lng)
                        : `[${p.position[0]}, ${p.position[2]}]`}
                    </span>
                  </span>
                  <span className="verified-source-line">
                    {p.verifiedBy ?? "Relevé terrain vérifié"} ·{" "}
                    {p.resolved ? "Résolu" : `Priorité ${item.priorityScore}`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
