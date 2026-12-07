import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  Compass,
  Cpu,
  Crosshair,
  History,
  Layers,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import type { AssetStatus } from "../assets/asset.types";
import type { Asset } from "../entities/Asset";
import {
  BAB_EZZOUAR_PERIMETER,
  formatLatLng,
  localToLatLng,
  toPersistentUid,
} from "../geospatial/GeoReference";
import { useUrbanStore } from "../store/useUrbanStore";
import { AssetSystem } from "../systems/AssetSystem";
import { MonitoringSystem } from "../systems/MonitoringSystem";

interface AssetInspectorProps {
  asset: Asset | null;
}

const STATUS_OPTIONS: { value: AssetStatus; label: string }[] = [
  { value: "operational", label: "Nominal" },
  { value: "warning", label: "À surveiller" },
  { value: "critical", label: "Critique" },
];

export function AssetInspector({ asset }: AssetInspectorProps) {
  const [showHistory, setShowHistory] = useState(false);
  const [showSmartBuilding, setShowSmartBuilding] = useState(false);
  const [floorInput, setFloorInput] = useState("4");
  const [zoomPhoto, setZoomPhoto] = useState<{ url: string; caption: string } | null>(null);

  const incidents = useUrbanStore((state) => state.incidents);
  const problems = useUrbanStore((state) => state.problems);
  const selectedProblemId = useUrbanStore((state) => state.selectedProblemId);
  const selectAsset = useUrbanStore((state) => state.selectAsset);
  const selectProblem = useUrbanStore((state) => state.selectProblem);
  const focusCameraOn = useUrbanStore((state) => state.focusCameraOn);
  const goToGpsDirect = useUrbanStore((state) => state.goToGpsDirect);
  const setAssetStatus = useUrbanStore((state) => state.setAssetStatus);
  const toggleProblemResolved = useUrbanStore(
    (state) => state.toggleProblemResolved
  );
  const updateBuildingFloors = useUrbanStore(
    (state) => state.updateBuildingFloors
  );

  const selectedProblem = selectedProblemId
    ? problems.find((p) => p.id === selectedProblemId) ?? null
    : null;

  // 1. Verified Problem Georeferenced Inspector
  if (selectedProblem) {
    const geo =
      selectedProblem.lat !== undefined && selectedProblem.lng !== undefined
        ? { lat: selectedProblem.lat, lng: selectedProblem.lng }
        : localToLatLng(selectedProblem.position[0], selectedProblem.position[2]);
    const severityLabel = selectedProblem.resolved
      ? "RÉSOLU"
      : selectedProblem.severity >= 0.85
        ? "CRITIQUE"
        : "MODÉRÉ";

    return (
      <section className="spec-card inspector-card">
        <div className="spec-card-header">
          <span className="spec-index">01</span>
          <span className="spec-kicker">SIGNALEMENT VÉRIFIÉ</span>
          <span
            className={`status-pill header-pill ${
              selectedProblem.resolved
                ? "status-operational"
                : selectedProblem.severity >= 0.85
                  ? "status-critical"
                  : "status-warning"
            }`}
          >
            {severityLabel}
          </span>
          <button
            type="button"
            className="inspector-close-btn"
            aria-label="Fermer l'inspecteur"
            onClick={() => selectProblem(null)}
          >
            ×
          </button>
        </div>

        <div className="inspector-body">
          <div className="inspector-title-row">
            <div>
              <div className="asset-id-chip">
                <ShieldCheck size={11} />
                <span>{selectedProblem.uid ?? toPersistentUid(selectedProblem.id)}</span>
              </div>
              <h2 className="inspector-title">{selectedProblem.title}</h2>
              <div className="inspector-subtitle">
                {selectedProblem.zone} · {BAB_EZZOUAR_PERIMETER.commune.name}
              </div>
            </div>
          </div>

          <div className="spec-table">
            <div className="spec-row">
              <span className="spec-key">Identifiant unique</span>
              <span className="spec-val">
                {selectedProblem.uid ?? toPersistentUid(selectedProblem.id)}
              </span>
            </div>
            <div className="spec-row">
              <span className="spec-key">Coordonnées WGS84</span>
              <button
                type="button"
                className="gps-link-btn"
                title="Aller directement à cette coordonnée GPS"
                onClick={() => goToGpsDirect(geo.lat, geo.lng, selectedProblem.title)}
              >
                <MapPin size={11} />
                <span>{formatLatLng(geo.lat, geo.lng)}</span>
              </button>
            </div>
            <div className="spec-row">
              <span className="spec-key">Position locale (m)</span>
              <span className="spec-val">
                [{selectedProblem.position[0]}, {selectedProblem.position[2]}]
              </span>
            </div>
            <div className="spec-row">
              <span className="spec-key">Périmètre admin.</span>
              <span className="spec-val">
                {BAB_EZZOUAR_PERIMETER.commune.name} ·{" "}
                {BAB_EZZOUAR_PERIMETER.daira.name} ·{" "}
                {BAB_EZZOUAR_PERIMETER.wilaya.name}
              </span>
            </div>
            <div className="spec-row">
              <span className="spec-key">Source vérifiée</span>
              <span className="spec-val">
                {selectedProblem.verifiedBy ?? "Relevé terrain certifié"}
              </span>
            </div>
            <div className="spec-row">
              <span className="spec-key">Date validation</span>
              <span className="spec-val">
                {selectedProblem.verifiedAt ?? "04/12/2026"} ·{" "}
                {selectedProblem.sourceType ?? "Terrain"}
              </span>
            </div>
            <div className="spec-row">
              <span className="spec-key">Gravité / Coût est.</span>
              <span className="spec-val">
                {Math.round(selectedProblem.severity * 100)}% ·{" "}
                {selectedProblem.estimatedCostDzd.toLocaleString("fr-FR")} DZD
              </span>
            </div>
            <div className="spec-row">
              <span className="spec-key">Intervention</span>
              <span className="spec-val">{selectedProblem.fix}</span>
            </div>
          </div>

          {/* Evidence Field Photos */}
          {selectedProblem.evidencePhotos &&
            selectedProblem.evidencePhotos.length > 0 && (
              <div
                className={`evidence-gallery ${
                  selectedProblem.evidencePhotos.length === 1 ? "single" : ""
                }`}
              >
                {selectedProblem.evidencePhotos.map((photo, idx) => (
                  <figure
                    key={idx}
                    className="evidence-figure"
                    onClick={() => setZoomPhoto(photo)}
                    title="Cliquer pour agrandir la photo du constat"
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption}
                      className="evidence-img"
                    />
                    <figcaption className="evidence-cap">
                      {photo.caption}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}

          {zoomPhoto && (
            <div
              className="evidence-lightbox"
              role="dialog"
              aria-modal="true"
              onClick={() => setZoomPhoto(null)}
            >
              <div
                className="evidence-lightbox-card"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={zoomPhoto.url}
                  alt={zoomPhoto.caption}
                  className="evidence-lightbox-img"
                />
                <div className="evidence-lightbox-foot">
                  <span>{zoomPhoto.caption}</span>
                  <button
                    type="button"
                    className="btn-burgundy-sm"
                    onClick={() => setZoomPhoto(null)}
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* AI Verification & Perimeter Validation Report */}
          {selectedProblem.aiReport && (
            <div className="ai-report-box">
              <div className="ai-report-head">
                <ShieldCheck size={14} />
                <span>
                  RAPPORT VÉRIFIÉ & VALIDÉ PAR AI ·{" "}
                  {Math.round(selectedProblem.aiReport.confidence * 100)}%
                </span>
              </div>
              <div className="ai-report-perim">
                {selectedProblem.aiReport.perimeterCheck}
              </div>
              <p className="ai-report-summary">
                {selectedProblem.aiReport.summary}
              </p>
              <div className="ai-report-tags">
                {selectedProblem.aiReport.detectedCategories.map((cat) => (
                  <span key={cat} className="ai-report-tag">
                    {cat}
                  </span>
                ))}
              </div>
              <div className="ai-report-meta">
                {selectedProblem.aiReport.model} ·{" "}
                {selectedProblem.aiReport.validatedAt}
              </div>
            </div>
          )}

          <div className="inspector-actions">
            <button
              type="button"
              className="btn-charcoal-sm"
              onClick={() => focusCameraOn(selectedProblem.position, [32, 22, 32])}
            >
              <Crosshair size={12} />
              <span>Centrer carte 3D</span>
            </button>
            <button
              type="button"
              className="btn-burgundy-sm"
              onClick={() => toggleProblemResolved(selectedProblem.id)}
            >
              <CheckCircle2 size={12} />
              <span>
                {selectedProblem.resolved ? "Réouvrir constat" : "Marquer résolu"}
              </span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  // 2. Empty default summary if nothing selected
  if (!asset) {
    return (
      <section className="spec-card inspector-card inspector-compact">
        <div className="spec-card-header">
          <span className="spec-index">01</span>
          <span className="spec-kicker">INSPECTEUR GÉORÉFÉRENCÉ</span>
          <span className="status-pill status-operational header-pill">ACTIF</span>
        </div>
        <div className="inspector-body">
          <div className="micro-note">
            <MapPin size={12} className="micro-note-inline-icon" />
            Cliquez sur un bâtiment, une rue, un carrefour, un équipement ou un
            signalement vérifié sur la carte 3D pour afficher son identifiant unique
            et ses coordonnées WGS84.
          </div>
        </div>
      </section>
    );
  }

  // 3. Georeferenced Asset Inspector
  const openIncidents = AssetSystem.countOpenIncidents(
    incidents,
    asset.asset_id
  );
  const assets = useUrbanStore.getState().assets;
  const observedAssets =
    asset.asset_type === "camera"
      ? MonitoringSystem.getAssetsInCameraZone(assets, asset)
      : [];

  return (
    <section className="spec-card inspector-card">
      <div className="spec-card-header">
        <span className="spec-index">01</span>
        <span className="spec-kicker">OBJET GÉORÉFÉRENCÉ</span>
        <span className={`status-pill status-${asset.status} header-pill`}>
          {asset.status}
        </span>
        <button
          type="button"
          className="inspector-close-btn"
          aria-label="Fermer l'inspecteur"
          onClick={() => selectAsset(null)}
        >
          ×
        </button>
      </div>

      <div className="inspector-body">
        <div className="inspector-title-row">
          <div>
            <div className="asset-id-chip">
              <Compass size={11} />
              <span>{asset.uid}</span>
            </div>
            <h2 className="inspector-title">{asset.name}</h2>
            <div className="inspector-subtitle">
              {asset.categoryLabel} · {asset.zone}
            </div>
          </div>
        </div>

        <div className="spec-table">
          <div className="spec-row">
            <span className="spec-key">Identifiant unique</span>
            <span className="spec-val">{asset.uid}</span>
          </div>
          <div className="spec-row">
            <span className="spec-key">Coordonnées WGS84</span>
            <button
              type="button"
              className="gps-link-btn"
              title="Aller directement à cette coordonnée GPS"
              onClick={() => goToGpsDirect(asset.geo.lat, asset.geo.lng, asset.name)}
            >
              <MapPin size={11} />
              <span>{formatLatLng(asset.geo.lat, asset.geo.lng)}</span>
            </button>
          </div>
          <div className="spec-row">
            <span className="spec-key">Position locale (m)</span>
            <span className="spec-val">
              [{asset.position[0]}, {asset.position[2]}] · Alt. {asset.geo.altitudeM} m
            </span>
          </div>
          <div className="spec-row">
            <span className="spec-key">Périmètre admin.</span>
            <span className="spec-val">
              {asset.administrative.commune} · {asset.administrative.daira} ·{" "}
              {asset.administrative.wilaya}
            </span>
          </div>
          <div className="spec-row">
            <span className="spec-key">Emprise au sol</span>
            <span className="spec-val">
              {asset.footprint_m2.toLocaleString("fr-FR")} m² ({asset.dimensions[0]} ×{" "}
              {asset.dimensions[2]} m)
            </span>
          </div>
          {asset.asset_type === "building" && (
            <div className="spec-row">
              <span className="spec-key">Étages (niveaux)</span>
              <span className="spec-val">
                {asset.floors !== null && asset.floors !== undefined
                  ? `${asset.floors} étages (${Math.round(asset.dimensions[1])} m)`
                  : "Non renseigné (relevé terrain requis)"}
              </span>
            </div>
          )}
          <div className="spec-row">
            <span className="spec-key">{asset.telemetry.metricLabel}</span>
            <span className="spec-val">{asset.telemetry.metricValue}</span>
          </div>
          <div className="spec-row">
            <span className="spec-key">Source autorisée</span>
            <span className="spec-val">{asset.data_source}</span>
          </div>
          <div className="spec-row">
            <span className="spec-key">Provenance donnée</span>
            <span className="status-pill status-operational" style={{ fontSize: 10 }}>
              VÉRIFIÉ / RÉFÉRENCÉ
            </span>
          </div>
          <div className="spec-row">
            <span className="spec-key">Dernier relevé</span>
            <span className="spec-val">
              {asset.last_inspection} · {openIncidents} incident(s)
            </span>
          </div>
        </div>

        {/* Inline progressive floor update when building floors are missing */}
        {asset.asset_type === "building" &&
          (asset.floors === null || asset.floors === undefined) && (
            <div className="camera-zone-box">
              <div className="camera-zone-head">
                <span className="camera-zone-head-title">
                  <Layers size={13} />
                  <span>Compléter les étages (Relevé terrain)</span>
                </span>
              </div>
              <div className="floor-fill-row">
                <input
                  type="number"
                  min={1}
                  max={30}
                  className="field-input floor-fill-input"
                  value={floorInput}
                  onChange={(e) => setFloorInput(e.target.value)}
                  aria-label="Nombre d'étages"
                />
                <button
                  type="button"
                  className="btn-burgundy-sm"
                  style={{ flex: 1 }}
                  onClick={() =>
                    updateBuildingFloors(
                      asset.asset_id,
                      Math.max(1, Number(floorInput) || 1),
                      "Relevé terrain direct"
                    )
                  }
                >
                  Valider étages
                </button>
              </div>
            </div>
          )}

        {asset.asset_type === "building" && (
          <div className="camera-zone-box">
            <div className="camera-zone-head">
              <span className="camera-zone-head-title">
                <Building2 size={13} />
                <span>Smart Building (P2 · Étages)</span>
              </span>
              <button
                type="button"
                className="gps-link-btn"
                onClick={() => setShowSmartBuilding((p) => !p)}
              >
                {showSmartBuilding ? "Masquer" : "Explorer étages"}
              </button>
            </div>
            {showSmartBuilding && (
              <div className="smart-building-grid">
                <div className="micro-note">
                  <Cpu size={12} className="micro-note-inline-icon" />
                  Télémétrie IoT ci-dessous <strong>[SIMULÉ — démonstration P2]</strong> (compteurs électriques, pression eau, capteurs fumée).
                </div>
                {Array.from({
                  length: Math.min(8, Math.max(1, asset.floors ?? 3)),
                }).map((_, idx) => {
                  const floorNum = idx;
                  const floorLabel = floorNum === 0 ? "RDC · Accueil / Commerce" : `Étage ${floorNum}`;
                  const kw = 4.2 + ((idx * 1.7 + asset.footprint_m2 / 250) % 6.5);
                  const isAlertFloor = asset.status !== "operational" && idx === 0;
                  return (
                    <div
                      key={floorLabel}
                      className={`spec-row smart-floor-row ${isAlertFloor ? "alert" : ""}`}
                    >
                      <span className="spec-key">{floorLabel}</span>
                      <span className="spec-val">
                        {kw.toFixed(1)} kW [SIMULÉ] · {isAlertFloor ? "Alerte technique" : "Capteurs OK"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {asset.asset_type === "camera" && observedAssets.length > 0 && (
          <div className="camera-zone-box">
            <div className="camera-zone-head">
              <span>
                Zone couverte ({observedAssets.length} objets dans 45 m)
              </span>
            </div>
            <div className="observed-chips">
              {observedAssets.slice(0, 6).map((item) => (
                <button
                  key={item.asset_id}
                  type="button"
                  className="observed-chip"
                  onClick={() => selectAsset(item.asset_id)}
                >
                  {item.asset_id}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="status-switcher" aria-label="Changer l'état vérifié">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`status-switch-btn ${
                asset.status === opt.value ? "active" : ""
              }`}
              onClick={() => setAssetStatus(asset.asset_id, opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="inspector-actions">
          <button
            type="button"
            className="btn-charcoal-sm"
            onClick={() => {
              const span = Math.max(asset.dimensions[0], asset.dimensions[2]);
              const d = Math.min(180, Math.max(42, Math.round(span * 0.95)));
              focusCameraOn(asset.position, [d, Math.round(d * 0.72), d]);
            }}
          >
            <Crosshair size={13} />
            <span>Centrer caméra</span>
          </button>

          <button
            type="button"
            className="btn-charcoal-sm"
            onClick={() => setShowHistory((prev) => !prev)}
          >
            <History size={13} />
            <span>
              {showHistory
                ? "Masquer historique"
                : `Historique (${asset.history.length})`}
            </span>
          </button>
        </div>

        {showHistory && (
          <div className="history-list">
            {asset.history.map((entry) => (
              <div key={entry.id} className="history-item">
                <div className="history-top">
                  <strong>{entry.action}</strong>
                  <span>{entry.date}</span>
                </div>
                <div className="history-detail">{entry.detail}</div>
                <div className="history-actor">{entry.actor}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
