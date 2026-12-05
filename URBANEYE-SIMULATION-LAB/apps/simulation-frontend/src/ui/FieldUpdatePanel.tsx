import { useState } from "react";
import { CheckCircle2, Database, FilePlus2, History, Layers, MapPin } from "lucide-react";
import { FIELD_SURVEY_BATCHES } from "../geospatial/fieldUpdates";
import type { ProblemType } from "../madina/types";
import { useUrbanStore } from "../store/useUrbanStore";
import { MapsDirectWidget } from "./MapsDirectWidget";

const PROBLEM_TYPE_OPTIONS: { value: ProblemType; label: string }[] = [
  { value: "pothole", label: "Voirie · Nid-de-poule / affaissement" },
  { value: "broken_sidewalk", label: "Trottoir dégradé / accès PMR" },
  { value: "broken_streetlight", label: "Éclairage public hors service" },
  { value: "overflowing_bin", label: "Propreté · Conteneur saturé" },
  { value: "badly_placed_bin", label: "Propreté · Bac mal implanté" },
  { value: "litter", label: "Dépôt sauvage / gravats" },
  { value: "missing_green_buffer", label: "Espace public · Îlot sans ombre" },
  { value: "missing_school_crosswalk", label: "Sécurité · Passage piéton manquant" },
  { value: "chaotic_speedbumps", label: "Voirie · Ralentisseur non normé" },
];

export function FieldUpdatePanel() {
  const assets = useUrbanStore((state) => state.assets);
  const problems = useUrbanStore((state) => state.problems);
  const appliedBatchIds = useUrbanStore((state) => state.appliedBatchIds);
  const fieldUpdates = useUrbanStore((state) => state.fieldUpdates);
  const applyFieldSurveyBatch = useUrbanStore(
    (state) => state.applyFieldSurveyBatch
  );
  const submitFieldProblem = useUrbanStore((state) => state.submitFieldProblem);

  const [title, setTitle] = useState("");
  const [type, setType] = useState<ProblemType>("pothole");
  const [zone, setZone] = useState("Boulevard Houari Boumediene");
  const [coordX, setCoordX] = useState("24");
  const [coordZ, setCoordZ] = useState("0");
  const [fix, setFix] = useState("Réfection ponctuelle + contrôle conformité");
  const [sourceType, setSourceType] = useState("Relevé terrain géolocalisé");
  const [showPickerMap, setShowPickerMap] = useState(true);

  const buildings = assets.filter((a) => a.asset_type === "building");
  const buildingsWithFloors = buildings.filter(
    (b) => b.floors !== null && b.floors !== undefined
  ).length;
  const resolvedCount = problems.filter((p) => p.resolved).length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const x = Math.max(-270, Math.min(270, Number(coordX) || 0));
    const z = Math.max(-270, Math.min(270, Number(coordZ) || 0));
    submitFieldProblem({
      title,
      type,
      zone,
      x,
      z,
      fix,
      sourceType,
      verifiedBy: "Brigade Terrain APC Bab Ezzouar",
    });
    setTitle("");
  };

  return (
    <div className="tab-pane">
      {/* Coverage KPIs */}
      <div className="intel-card">
        <div className="intel-head">
          <Database size={12} />
          <span>COMPLÉTUDE SOCLE GÉORÉFÉRENCÉ</span>
        </div>
        <div className="impact-table">
          <div className="impact-row">
            <span>Bâtiments avec étages vérifiés</span>
            <strong>
              {buildingsWithFloors} / {buildings.length}
            </strong>
          </div>
          <div className="impact-row">
            <span>Signalements terrain vérifiés</span>
            <strong>
              {problems.length} ({resolvedCount} résolu{resolvedCount > 1 ? "s" : ""})
            </strong>
          </div>
          <div className="impact-row">
            <span>Sources autorisées synchronisées</span>
            <strong>{appliedBatchIds.length} / {FIELD_SURVEY_BATCHES.length} lots</strong>
          </div>
        </div>
      </div>

      {/* Progressive Authorized Source Batches */}
      <div className="intel-card">
        <div className="intel-head">
          <Layers size={12} />
          <span>MISE À JOUR PROGRESSIVE (SOURCES AUTORISÉES)</span>
        </div>
        <div className="plan-list">
          {FIELD_SURVEY_BATCHES.map((batch) => {
            const isApplied = appliedBatchIds.includes(batch.id);
            return (
              <div key={batch.id} className="batch-card">
                <div className="batch-head">
                  <strong>{batch.title}</strong>
                  <span className="est-pill">
                    {isApplied ? "INTÉGRÉ" : "DISPONIBLE"}
                  </span>
                </div>
                <p className="micro-note" style={{ margin: "4px 0 8px" }}>
                  {batch.description}
                </p>
                <div className="batch-footer">
                  <span className="micro-note">{batch.source}</span>
                  <button
                    type="button"
                    className={isApplied ? "btn-charcoal-sm" : "btn-burgundy-sm"}
                    disabled={isApplied}
                    onClick={() => applyFieldSurveyBatch(batch.id)}
                  >
                    <CheckCircle2 size={12} />
                    <span>{isApplied ? "Lot appliqué" : "Intégrer le lot"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Manual Field Survey Submission + Maps Direct GPS Picker */}
      <form className="intel-card" onSubmit={handleCreate}>
        <div className="intel-head">
          <FilePlus2 size={12} />
          <span>AJOUTER UN RELEVÉ TERRAIN VÉRIFIÉ</span>
          <button
            type="button"
            className="mini-btn"
            onClick={() => setShowPickerMap((v) => !v)}
          >
            <MapPin size={11} />
            <span>{showPickerMap ? "Masquer Maps" : "Maps GPS"}</span>
          </button>
        </div>

        {showPickerMap && (
          <MapsDirectWidget
            compact
            onValidPick={(_lat, _lng, x, z) => {
              setCoordX(String(Math.round(x)));
              setCoordZ(String(Math.round(z)));
            }}
          />
        )}

        <label className="field-lbl">
          Intitulé du constat vérifié
          <input
            type="text"
            className="field-input"
            placeholder="Ex: Affaissement chaussée devant APC"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </label>

        <label className="field-lbl">
          Catégorie d'anomalie
          <select
            className="filter-select"
            value={type}
            onChange={(e) => setType(e.target.value as ProblemType)}
          >
            {PROBLEM_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <div className="field-row-2">
          <label className="field-lbl">
            Est / X (m)
            <input
              type="number"
              className="field-input"
              min={-270}
              max={270}
              value={coordX}
              onChange={(e) => setCoordX(e.target.value)}
            />
          </label>
          <label className="field-lbl">
            Sud / Z (m)
            <input
              type="number"
              className="field-input"
              min={-270}
              max={270}
              value={coordZ}
              onChange={(e) => setCoordZ(e.target.value)}
            />
          </label>
        </div>

        <label className="field-lbl">
          Adresse / Zone administrative
          <input
            type="text"
            className="field-input"
            value={zone}
            onChange={(e) => setZone(e.target.value)}
          />
        </label>

        <label className="field-lbl">
          Source autorisée
          <select
            className="filter-select"
            value={sourceType}
            onChange={(e) => setSourceType(e.target.value)}
          >
            <option value="Relevé terrain géolocalisé">Relevé terrain géolocalisé</option>
            <option value="Source autorisée APC Bab Ezzouar">Source autorisée APC Bab Ezzouar</option>
            <option value="Audit technique Wilaya 16">Audit technique Wilaya 16</option>
          </select>
        </label>

        <label className="field-lbl">
          Action corrective recommandée
          <input
            type="text"
            className="field-input"
            value={fix}
            onChange={(e) => setFix(e.target.value)}
          />
        </label>

        <button type="submit" className="btn-burgundy-sm full-width-btn">
          <FilePlus2 size={12} />
          <span>Publier sur la carte 3D</span>
        </button>
      </form>

      {/* Audit Log */}
      <div className="intel-card">
        <div className="intel-head">
          <History size={12} />
          <span>JOURNAL DES MISES À JOUR ({fieldUpdates.length})</span>
        </div>
        <div className="history-list">
          {fieldUpdates.slice(0, 8).map((upd) => (
            <div key={upd.id} className="history-item">
              <div className="history-top">
                <strong>{upd.targetId}</strong>
                <span>{upd.timestamp}</span>
              </div>
              <div className="history-detail">{upd.summary}</div>
              <div className="history-actor">{upd.source}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
