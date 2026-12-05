import { useMemo } from "react";
import {
  Activity,
  Eye,
  Layers,
  Play,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Users,
  Wind,
} from "lucide-react";
import { formatLatLng } from "../geospatial/GeoReference";
import { computeOptimalBinPlacements } from "../madina/BinPlacementEngine";
import { computeEnvironmentalAudit } from "../madina/EnvironmentAuditEngine";
import { estimateDistrictPopulation } from "../madina/EstimationEngine";
import { computeImpactScore } from "../madina/ImpactScoreEngine";
import { optimizeUrbanFixes } from "../madina/OptimizationEngine";
import { computeMobilityKPIs } from "../mobility/SimulationEngine";
import { useUrbanStore } from "../store/useUrbanStore";

export function DecisionIntelligencePanel() {
  const assets = useUrbanStore((state) => state.assets);
  const agents = useUrbanStore((state) => state.agents);
  const signals = useUrbanStore((state) => state.signals);
  const parkingZones = useUrbanStore((state) => state.parkingZones);
  const conflicts = useUrbanStore((state) => state.conflicts);
  const problems = useUrbanStore((state) => state.problems);
  const sensors = useUrbanStore((state) => state.sensors);
  const conflictEvents = useUrbanStore((state) => state.conflictEvents);
  const throughputArrivals = useUrbanStore((state) => state.throughputArrivals);
  const showAiBinsLayer = useUrbanStore((state) => state.showAiBinsLayer);
  const toggleAiBinsLayer = useUrbanStore((state) => state.toggleAiBinsLayer);
  const showEnvAuditLayer = useUrbanStore((state) => state.showEnvAuditLayer);
  const toggleEnvAuditLayer = useUrbanStore(
    (state) => state.toggleEnvAuditLayer
  );
  const setSceneCompareMode = useUrbanStore(
    (state) => state.setSceneCompareMode
  );
  const setIsAnimatingCompare = useUrbanStore(
    (state) => state.setIsAnimatingCompare
  );
  const goToGpsDirect = useUrbanStore((state) => state.goToGpsDirect);

  const estimation = useMemo(
    () => estimateDistrictPopulation(assets, agents),
    [assets, agents]
  );
  const rankedPlan = useMemo(
    () => optimizeUrbanFixes(problems, estimation.population.mid),
    [problems, estimation.population.mid]
  );
  const kpis = useMemo(
    () =>
      computeMobilityKPIs({
        agents,
        signals,
        parkingZones,
        conflicts,
        conflictEvents,
        throughputArrivals,
      }),
    [agents, signals, parkingZones, conflicts, conflictEvents, throughputArrivals]
  );
  const impact = useMemo(
    () =>
      computeImpactScore({
        problems,
        rankedPlan,
        kpis,
        appliedRoadClosure: false,
      }),
    [problems, rankedPlan, kpis]
  );
  const binProposals = useMemo(
    () => computeOptimalBinPlacements(assets),
    [assets]
  );
  const envAudit = useMemo(
    () => computeEnvironmentalAudit(problems, sensors, assets),
    [problems, sensors, assets]
  );

  return (
    <div className="tab-pane">
      {/* 0. Architecture VisionUrbain : 3 Niveaux */}
      <div className="intel-card">
        <div className="intel-head">
          <Layers size={13} />
          <span>VISIONURBAIN · 3 NIVEAUX OPÉRATIONNELS</span>
        </div>
        <div className="impact-table">
          <div className="impact-row">
            <span>1. Digital Twin (Territoire réel)</span>
            <strong>51 bât. · 14 rues · GPS</strong>
          </div>
          <div className="impact-row">
            <span>2. Urban Intelligence (IA &amp; Audit)</span>
            <strong>{problems.length} constats · {envAudit.hotspots.length} zones</strong>
          </div>
          <div className="impact-row">
            <span>3. Urban Operations (APC &amp; Terrain)</span>
            <strong>Cycle 7 étapes + alertes</strong>
          </div>
        </div>
      </div>

      {/* 1. Impact Score Avant / Après */}
      <div className="intel-card">
        <div className="intel-head">
          <TrendingUp size={13} />
          <span>IMPACT SCORE (AVANT / APRÈS)</span>
          <span className="est-pill">ESTIMÉ</span>
        </div>

        <div className="score-pair">
          <div className="score-box score-reality">
            <span>Sans l'idée</span>
            <strong>{impact.realityScore}/100</strong>
          </div>
          <div className="score-box score-optimized">
            <span>Avec Madina Twin</span>
            <strong>{impact.optimizedScore}/100</strong>
          </div>
        </div>

        <div className="impact-table">
          <div className="impact-row">
            <span>Propreté estimée</span>
            <strong>
              {impact.cleanlinessIndex.reality.mid} →{" "}
              {impact.cleanlinessIndex.optimized.mid}/100
            </strong>
          </div>
          <div className="impact-row">
            <span>Citoyens touchés / j</span>
            <strong>
              {impact.peopleImpacted.min} – {impact.peopleImpacted.max}
            </strong>
          </div>
          <div className="impact-row">
            <span>Coût total estimé</span>
            <strong>
              {impact.estimatedCostMdzd.min} – {impact.estimatedCostMdzd.max} M DZD
            </strong>
          </div>
        </div>

        <button
          type="button"
          className="btn-burgundy-sm full-width-btn"
          onClick={() => {
            setSceneCompareMode("split");
            setIsAnimatingCompare(true);
          }}
        >
          <Play size={12} />
          <span>Animer comparaison 3D (Avant → Après)</span>
        </button>
      </div>

      {/* 2. Estimation 3D Population par étages */}
      <div className="intel-card">
        <div className="intel-head">
          <Users size={13} />
          <span>ESTIMATION 3D POPULATION (PAR ÉTAGES)</span>
          <span className="est-pill">INCERTITUDE</span>
        </div>
        <div className="impact-table">
          <div className="impact-row">
            <span>Population estimée secteur</span>
            <strong>
              {estimation.population.min} – {estimation.population.max}{" "}
              {estimation.population.unit}
            </strong>
          </div>
          <div className="impact-row">
            <span>Bâtiments modélisés</span>
            <strong>
              {assets.filter((a) => a.asset_type === "building").length} (emprise × étages)
            </strong>
          </div>
        </div>
        <div className="micro-note">{estimation.heightCorrectionNote}</div>
      </div>

      {/* 3. Placement optimal des poubelles par l'IA */}
      <div className="intel-card">
        <div className="intel-head">
          <Trash2 size={13} />
          <span>PLACEMENT IA DES POUBELLES ({binProposals.length} POINTS)</span>
        </div>
        <div className="micro-note">
          Calculé selon 4 critères : <strong>population 3D</strong>,{" "}
          <strong>espacement équilibré</strong>, <strong>retrait des entrées sensibles</strong>{" "}
          (écoles, CFPA, APC, mosquée) et <strong>accès collecte voirie</strong>.
        </div>

        <button
          type="button"
          className={`btn-charcoal-sm full-width-btn ${
            showAiBinsLayer ? "active-outline" : ""
          }`}
          onClick={toggleAiBinsLayer}
        >
          <Eye size={13} />
          <span>
            {showAiBinsLayer
              ? "Masquer abris IA sur la carte 3D"
              : "Afficher emplacements IA sur la carte 3D"}
          </span>
        </button>

        <div className="plan-list plan-list-scroll-sm">
          {binProposals.map((bin) => (
            <button
              key={bin.id}
              type="button"
              className="plan-row"
              onClick={() => {
                if (!showAiBinsLayer) toggleAiBinsLayer();
                goToGpsDirect(bin.lat, bin.lng, `${bin.id} · ${bin.zone}`);
              }}
            >
              <span className="plan-rank">{bin.recommendedBins}×</span>
              <div className="plan-main">
                <strong>
                  {bin.id} · {bin.zone}
                </strong>
                <span>{bin.rationale}</span>
                <span className="verified-source-line">
                  {formatLatLng(bin.lat, bin.lng)} · Espacement {bin.nearestOtherBinM} m
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 3b. P1 Audit Environnemental & Hotspots */}
      <div className="intel-card">
        <div className="intel-head">
          <Wind size={13} />
          <span>P1 · AUDIT ENVIRONNEMENTAL</span>
          <span className="est-pill">MIXTE VÉRIFIÉ / SIMULÉ</span>
        </div>
        <div className="impact-table">
          <div className="impact-row">
            <span>Score environnemental global</span>
            <strong>{envAudit.overallScore}/100</strong>
          </div>
          <div className="impact-row">
            <span>Pression déchets (constats)</span>
            <strong>{envAudit.wastePressureIndex}/100 [VÉRIFIÉ]</strong>
          </div>
          <div className="impact-row">
            <span>Indice couvert végétal</span>
            <strong>{envAudit.vegetationCoveragePct}% [MODÈLE 3D]</strong>
          </div>
        </div>

        <button
          type="button"
          className={`btn-charcoal-sm full-width-btn ${
            showEnvAuditLayer ? "active-outline" : ""
          }`}
          onClick={toggleEnvAuditLayer}
        >
          <Activity size={13} />
          <span>
            {showEnvAuditLayer
              ? "Masquer hotspots environnementaux 3D"
              : "Afficher Audit Environnemental 3D"}
          </span>
        </button>

        <div className="plan-list plan-list-scroll-sm">
          {envAudit.hotspots.map((hs) => (
            <button
              key={hs.id}
              type="button"
              className="plan-row"
              onClick={() => {
                if (!showEnvAuditLayer) toggleEnvAuditLayer();
                goToGpsDirect(hs.lat, hs.lng, hs.title);
              }}
            >
              <span className="plan-rank">{hs.severityScore}</span>
              <div className="plan-main">
                <strong>{hs.title}</strong>
                <span>{hs.metricLabel}</span>
                <span className="verified-source-line">
                  {hs.dataOrigin === "verified_field"
                    ? "Source : Terrain vérifié"
                    : "Source : Capteur IoT SIMULÉ"}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 4. Roadmap MVP & Transparence Réel vs Simulé */}
      <div className="intel-card">
        <div className="intel-head">
          <ShieldCheck size={13} />
          <span>ROADMAP MVP (P0 / P1 / P2) &amp; TRANSPARENCE</span>
        </div>
        <div className="impact-table">
          <div className="impact-row">
            <span>P0 · Carte 3D + Signalement + Validation</span>
            <strong>Actif · Réel / GPS</strong>
          </div>
          <div className="impact-row">
            <span>P1 · Audit Environnemental + Preuves CV</span>
            <strong>Actif · Mixte</strong>
          </div>
          <div className="impact-row">
            <span>P2 · Smart Buildings &amp; IoT terrain</span>
            <strong>Explorateur [SIMULÉ]</strong>
          </div>
          <div className="impact-row">
            <span>Protection données &amp; vie privée</span>
            <strong>Loi 18-07 &amp; Loi 25-11 (DPO)</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
