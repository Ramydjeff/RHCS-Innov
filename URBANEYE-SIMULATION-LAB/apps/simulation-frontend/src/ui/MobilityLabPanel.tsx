import { useState } from "react";
import {
  Activity,
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  Pause,
  Play,
  RotateCcw,
  RouteOff,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { computeActualCyclingSurfacePercent } from "../mobility/road-network";
import { computeMobilityKPIs } from "../mobility/SimulationEngine";
import { useUrbanStore } from "../store/useUrbanStore";
import type { TrafficControlMode } from "../world/IntersectionSystem";
import {
  STRATEGY_PRESETS,
  type UrbanStrategy,
} from "../world/MobilityInfrastructure";

export function MobilityLabPanel() {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const scenarioConfig = useUrbanStore((state) => state.scenarioConfig);
  const agents = useUrbanStore((state) => state.agents);
  const signals = useUrbanStore((state) => state.signals);
  const parkingZones = useUrbanStore((state) => state.parkingZones);
  const edges = useUrbanStore((state) => state.edges);
  const conflicts = useUrbanStore((state) => state.conflicts);
  const predictions = useUrbanStore((state) => state.predictions);
  const recommendations = useUrbanStore((state) => state.recommendations);
  const conflictEvents = useUrbanStore((state) => state.conflictEvents);
  const throughputArrivals = useUrbanStore((state) => state.throughputArrivals);
  const simRunning = useUrbanStore((state) => state.simRunning);
  const simSpeed = useUrbanStore((state) => state.simSpeed);
  const simTimeS = useUrbanStore((state) => state.simTimeS);
  const comparisonReport = useUrbanStore((state) => state.comparisonReport);
  const whatIfPreview = useUrbanStore((state) => state.whatIfPreview);

  const setSimRunning = useUrbanStore((state) => state.setSimRunning);
  const setSimSpeed = useUrbanStore((state) => state.setSimSpeed);
  const resetMobility = useUrbanStore((state) => state.resetMobility);
  const applyStrategy = useUrbanStore((state) => state.applyStrategy);
  const updateScenarioConfig = useUrbanStore(
    (state) => state.updateScenarioConfig
  );
  const toggleRoadClosure = useUrbanStore((state) => state.toggleRoadClosure);
  const addParkingBonus = useUrbanStore((state) => state.addParkingBonus);
  const runComparison = useUrbanStore((state) => state.runComparison);
  const previewRecommendation = useUrbanStore(
    (state) => state.previewRecommendation
  );
  const acceptRecommendation = useUrbanStore(
    (state) => state.acceptRecommendation
  );
  const rejectRecommendation = useUrbanStore(
    (state) => state.rejectRecommendation
  );

  const kpis = computeMobilityKPIs({
    agents,
    signals,
    parkingZones,
    conflicts,
    conflictEvents,
    throughputArrivals,
  });

  const road004Closed = edges.some(
    (e) => e.roadId === "ROAD-004" && e.isClosed
  );
  const actualCyclingPct = computeActualCyclingSurfacePercent(edges);

  const mins = Math.floor(simTimeS / 60)
    .toString()
    .padStart(2, "0");
  const secs = (simTimeS % 60).toString().padStart(2, "0");
  const activeReport = whatIfPreview ?? comparisonReport;

  return (
    <div className="tab-pane">
      {/* Simulation Clock & Playback */}
      <div className="sim-playback-bar">
        <div className="sim-clock">
          <span className="sim-clock-label">HORLOGE (ÉTAT OBSERVÉ)</span>
          <strong>
            {mins}:{secs} / {scenarioConfig.durationMinutes}:00
          </strong>
        </div>

        <div className="sim-btns">
          <button
            type="button"
            className="btn-burgundy-sm"
            onClick={() => setSimRunning(!simRunning)}
          >
            {simRunning ? <Pause size={12} /> : <Play size={12} />}
            <span>{simRunning ? "Pause" : "Simuler"}</span>
          </button>

          {([1, 2, 5] as const).map((spd) => (
            <button
              key={spd}
              type="button"
              className={`speed-chip ${simSpeed === spd ? "active" : ""}`}
              onClick={() => setSimSpeed(spd)}
            >
              {spd}×
            </button>
          ))}

          <button
            type="button"
            className="btn-charcoal-sm"
            title="Réinitialiser la simulation (seed=42)"
            onClick={resetMobility}
          >
            <RotateCcw size={12} />
          </button>
        </div>
      </div>

      {/* Strategy Selector */}
      <div className="scenario-block">
        <div className="scenario-label">STRATÉGIE D'AMÉNAGEMENT</div>
        <div className="strategy-grid">
          {(Object.keys(STRATEGY_PRESETS) as UrbanStrategy[]).map((key) => {
            const p = STRATEGY_PRESETS[key];
            const active = scenarioConfig.strategy === key;
            return (
              <button
                key={key}
                type="button"
                className={`strategy-btn ${active ? "active" : ""}`}
                onClick={() => applyStrategy(key)}
              >
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scenario Parameters */}
      <div className="scenario-block">
        <div className="slider-head">
          <span className="scenario-label">ESPACE CYCLABLE (SURFACE)</span>
          <strong>
            Cible {scenarioConfig.cyclingRoadSpacePercent}% · Réel {actualCyclingPct}%
          </strong>
        </div>
        <input
          type="range"
          min={0}
          max={15}
          step={1}
          value={scenarioConfig.cyclingRoadSpacePercent}
          onChange={(e) => {
            const val = Number(e.target.value);
            updateScenarioConfig({
              cyclingRoadSpacePercent: val,
              protectedBikeLanes: val > 0,
            });
          }}
          className="mobility-slider"
        />

        <div className="param-row">
          <label className="scenario-label" htmlFor="park-cap-select">
            CAPACITÉ PARKING (+2/NIVEAU)
          </label>
          <select
            id="park-cap-select"
            className="severity-select"
            value={scenarioConfig.parkingCapacityLevel}
            onChange={(e) =>
              updateScenarioConfig({
                parkingCapacityLevel: Number(e.target.value),
              })
            }
          >
            <option value={0}>0 · Aucune</option>
            <option value={1}>1 · Faible (+2)</option>
            <option value={2}>2 · Moyenne (+4)</option>
            <option value={3}>3 · Élevée (+6)</option>
          </select>
        </div>

        <div className="param-row">
          <label className="scenario-label" htmlFor="traffic-ctrl-select">
            CONTRÔLEUR FEUX
          </label>
          <select
            id="traffic-ctrl-select"
            className="severity-select"
            value={scenarioConfig.trafficControlMode}
            onChange={(e) =>
              updateScenarioConfig({
                trafficControlMode: e.target.value as TrafficControlMode,
              })
            }
          >
            <option value="fixed">Fixed (18s fixe)</option>
            <option value="adaptive">Adaptive (règles déterministes)</option>
            <option value="ai_demo">Optimisation prédictive (Démo)</option>
          </select>
        </div>
      </div>

      {/* Primary Observed KPIs (compact 4-card strip) */}
      <div className="kpi-grid-4">
        <div className="kpi-box">
          <span className="kpi-num">{kpis.avgVehicleSpeedKmh}</span>
          <span className="kpi-lbl">km/h moy</span>
        </div>
        <div className="kpi-box">
          <span className="kpi-num">{kpis.congestionIndex}</span>
          <span className="kpi-lbl">Congestion</span>
        </div>
        <div className="kpi-box">
          <span className="kpi-num kpi-accent">{kpis.illegalParkingCount}</span>
          <span className="kpi-lbl">Illégaux</span>
        </div>
        <div className="kpi-box">
          <span className="kpi-num kpi-accent">{kpis.conflictEvents}</span>
          <span className="kpi-lbl">Conflits TTC</span>
        </div>
      </div>

      {/* Collapsible What-if, Predictions & Recommendations */}
      <button
        type="button"
        className="btn-charcoal-sm full-width-btn"
        onClick={() => setShowAdvanced((v) => !v)}
      >
        {showAdvanced ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        <span>
          {showAdvanced
            ? "Masquer détails & intelligence"
            : `Détails, What-if & Recommandations (${recommendations.length})`}
        </span>
      </button>

      {showAdvanced && (
        <>
          <div className="whatif-row">
            <button
              type="button"
              className="btn-charcoal-sm"
              onClick={() => toggleRoadClosure("ROAD-004")}
            >
              <RouteOff size={12} />
              <span>{road004Closed ? "Rouvrir ROAD-004" : "Fermer ROAD-004"}</span>
            </button>
            <button
              type="button"
              className="btn-charcoal-sm"
              onClick={() => addParkingBonus("PARK-MOTO-001", 2)}
            >
              <Wrench size={12} />
              <span>+2 Moto Central</span>
            </button>
          </div>

          <div className="kpi-grid-4">
            <div className="kpi-box">
              <span className="kpi-num">{kpis.completedTripsCount}</span>
              <span className="kpi-lbl">Trajets fin.</span>
            </div>
            <div className="kpi-box">
              <span className="kpi-num">{kpis.parkingOccupancyPct}%</span>
              <span className="kpi-lbl">Occ. Park</span>
            </div>
            <div className="kpi-box">
              <span className="kpi-num">{kpis.cyclingNetworkUsagePct}%</span>
              <span className="kpi-lbl">Pistes vélos</span>
            </div>
            <div className="kpi-box">
              <span className="kpi-num">{kpis.estimatedCo2Kg}</span>
              <span className="kpi-lbl">kg CO₂ est.</span>
            </div>
          </div>

          {predictions.length > 0 && (
            <div className="intel-card">
              <div className="intel-head">
                <Activity size={12} />
                <span>PRÉVISION COURT TERME (5 MIN)</span>
              </div>
              {predictions.slice(0, 2).map((p) => (
                <div key={p.id} className="pred-row">
                  <span>{p.indicator}</span>
                  <span className="pred-val">
                    {p.currentValue} → <strong>{p.predictedValue}</strong> ({p.trend})
                  </span>
                </div>
              ))}
            </div>
          )}

          {recommendations.length > 0 && (
            <div className="intel-card">
              <div className="intel-head">
                <Sparkles size={12} />
                <span>RECOMMANDATIONS OPÉRATIONNELLES</span>
              </div>
              {recommendations.slice(0, 2).map((rec) => (
                <div key={rec.id} className="rec-item">
                  <div className="rec-top">
                    <span className="rec-badge">{rec.priority}</span>
                    <strong>{rec.targetAsset}</strong>
                    <span className="rec-status">{rec.status}</span>
                  </div>
                  <div className="rec-desc">{rec.proposedIntervention}</div>
                  {rec.status === "pending" && (
                    <div className="rec-actions">
                      <button
                        type="button"
                        className="btn-charcoal-sm"
                        onClick={() => previewRecommendation(rec.id)}
                      >
                        <Eye size={11} />
                        <span>Simuler</span>
                      </button>
                      <button
                        type="button"
                        className="btn-burgundy-sm"
                        onClick={() => acceptRecommendation(rec.id)}
                      >
                        <Check size={11} />
                        <span>Appliquer</span>
                      </button>
                      <button
                        type="button"
                        className="btn-burgundy-outline"
                        onClick={() => rejectRecommendation(rec.id)}
                      >
                        <X size={11} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Traditional City vs Scenario Comparison */}
      <button
        type="button"
        className="btn-burgundy-sm full-width-btn"
        onClick={runComparison}
      >
        <BarChart3 size={13} />
        <span>Comparer Traditional vs {scenarioConfig.name} (seed=42)</span>
      </button>

      {activeReport && (
        <div className="comparison-box">
          <div className="comparison-head">
            <span>{activeReport.scenarioName}</span>
            <span>Trad.</span>
            <span>Scén.</span>
          </div>
          <div className="comparison-row">
            <span>Vitesse moy (km/h)</span>
            <span>{activeReport.traditional.avgVehicleSpeedKmh}</span>
            <strong>
              {activeReport.scenario.avgVehicleSpeedKmh} (
              {activeReport.deltas.speedDeltaPct >= 0 ? "+" : ""}
              {activeReport.deltas.speedDeltaPct}%)
            </strong>
          </div>
          <div className="comparison-row">
            <span>Attente moy (s)</span>
            <span>{activeReport.traditional.avgWaitingTimeS}</span>
            <strong>{activeReport.scenario.avgWaitingTimeS}</strong>
          </div>
          <div className="comparison-row">
            <span>Stationnements illégaux</span>
            <span>{activeReport.traditional.illegalParkingCount}</span>
            <strong>{activeReport.scenario.illegalParkingCount}</strong>
          </div>
          <div className="comparison-row">
            <span>Conflits TTC</span>
            <span>{activeReport.traditional.conflictEvents}</span>
            <strong>{activeReport.scenario.conflictEvents}</strong>
          </div>
          <div className="comparison-row">
            <span>CO₂ estimé (kg)</span>
            <span>{activeReport.traditional.estimatedCo2Kg}</span>
            <strong>{activeReport.scenario.estimatedCo2Kg}</strong>
          </div>
        </div>
      )}
    </div>
  );
}
