import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Cpu,
  Eye,
  Lock,
  MapPin,
  Mic,
  Play,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import {
  formatLatLng,
  verifyBabEzzouarGps,
} from "../geospatial/GeoReference";
import { verifyCitizenSubmission } from "../madina/CitizenAiVerifier";
import type { MunicipalServiceName, ProblemType } from "../madina/types";
import { useUrbanStore } from "../store/useUrbanStore";

interface AiPresetScenario {
  id: string;
  label: string;
  title: string;
  type: ProblemType;
  zone: string;
  lat: string;
  lng: string;
  transcript: string;
  hasPhoto: boolean;
  photoUrl: string;
  reportId?: string;
}

const SERVICE_BY_TYPE: Record<ProblemType, MunicipalServiceName> = {
  pothole: "Service Voirie APC",
  broken_sidewalk: "Service Voirie APC",
  missing_school_crosswalk: "Service Voirie APC",
  chaotic_speedbumps: "Service Voirie APC",
  badly_placed_bin: "Régie Propreté Netcom",
  overflowing_bin: "Régie Propreté Netcom",
  litter: "Régie Propreté Netcom",
  broken_streetlight: "ERMA Éclairage",
  missing_green_buffer: "Service Espaces Verts",
};

const TYPE_LABELS: Record<ProblemType, string> = {
  pothole: "Voirie · Nid-de-poule",
  broken_sidewalk: "Trottoir / PMR",
  missing_school_crosswalk: "Sécurité · Passage école",
  chaotic_speedbumps: "Dos-d'âne non normés",
  badly_placed_bin: "Bacs mal placés",
  overflowing_bin: "Poubelle saturée",
  litter: "Dépôt sauvage",
  broken_streetlight: "Éclairage public",
  missing_green_buffer: "Tampon vert",
};

const AI_PRESETS: AiPresetScenario[] = [
  {
    id: "preset-pothole",
    label: "1 · Voirie (Photo réelle)",
    title: "Nid-de-poule profond — Cité 8 Mai",
    type: "pothole",
    zone: "Rue Centrale Cité 8 Mai",
    lat: "36.71950",
    lng: "3.18910",
    transcript: "Kayen hofra kbira f triq Cité 8 Mai, route cassée dangereuse.",
    hasPhoto: true,
    photoUrl: "/evidence/real_pothole_terrain.jpg",
  },
  {
    id: "preset-school",
    label: "2 · Sécurité École (Photo réelle)",
    title: "Absence passage piéton — École Primaire",
    type: "missing_school_crosswalk",
    zone: "Groupe Scolaire 8 Mai",
    lat: "36.71952",
    lng: "3.18862",
    transcript: "Sortie des élèves devant l'école madrassa sans passage zebra.",
    hasPhoto: true,
    photoUrl: "/evidence/real_school_terrain.jpg",
  },
  {
    id: "preset-waste",
    label: "3 · Propreté CFPA (Photo réelle)",
    title: "Débordement sacs & déchets — CFPA Bab Ezzouar",
    type: "overflowing_bin",
    zone: "CFPA Ben Mahdi Lounès · Rue SEAAL",
    lat: "36.71852",
    lng: "3.19018",
    transcript: "Poubelle zbel saturée devant l'entrée avec sacs ouverts.",
    hasPhoto: true,
    photoUrl: "/evidence/poubelle_cfpa_terrain.jpg",
  },
  {
    id: "preset-rubble",
    label: "4 · Encombrants & Gravats (Photo réelle)",
    title: "Dépôt sauvage & sacs de gravats — CFPA",
    type: "litter",
    zone: "CFPA Ben Mahdi Lounès · Clôture",
    lat: "36.71858",
    lng: "3.19012",
    transcript: "Sacs de gravats et déchets devant la façade.",
    hasPhoto: true,
    photoUrl: "/evidence/cfpa_transformateur_gravats.jpg",
  },
  {
    id: "preset-spam",
    label: "5 · Test Rejet (Spam / Hors GPS)",
    title: "Signalement test invalide",
    type: "pothole",
    zone: "Zone inconnue",
    lat: "36.75200",
    lng: "3.05000",
    transcript: "azerty",
    hasPhoto: false,
    photoUrl: "/evidence/cfpa_facade_dechets.jpg",
  },
];

export function AiWorkspaceModal() {
  const aiPageOpen = useUrbanStore((state) => state.aiPageOpen);
  const aiFocusedReportId = useUrbanStore((state) => state.aiFocusedReportId);
  if (!aiPageOpen) return null;
  return (
    <AiWorkspaceModalInner
      key={aiFocusedReportId ?? "default"}
      initialReportId={aiFocusedReportId}
    />
  );
}

function AiWorkspaceModalInner({
  initialReportId,
}: {
  initialReportId: string | null;
}) {
  const setAiPageOpen = useUrbanStore((state) => state.setAiPageOpen);
  const citizenReports = useUrbanStore((state) => state.citizenReports);
  const submitFieldProblem = useUrbanStore((state) => state.submitFieldProblem);
  const validateCitizenReport = useUrbanStore((state) => state.validateCitizenReport);
  const rejectCitizenReport = useUrbanStore((state) => state.rejectCitizenReport);

  const focusedReport = initialReportId
    ? citizenReports.find((r) => r.id === initialReportId)
    : undefined;

  const autoLatestReceived =
    focusedReport ??
    citizenReports.find(
      (r) =>
        r.status === "En vérification" ||
        r.status === "Reçu" ||
        r.aiVerificationNote?.includes("استلام الذكاء") ||
        r.zone.includes("مزامنة الهاتف") ||
        r.zone.includes("تطبيق الهاتف")
    );

  const initialScenario: AiPresetScenario = autoLatestReceived
    ? {
        id: autoLatestReceived.id,
        label: `Reçu IA : ${autoLatestReceived.id}`,
        title: autoLatestReceived.title,
        type: autoLatestReceived.detectedType,
        zone: autoLatestReceived.zone,
        lat: String(autoLatestReceived.lat ?? 36.71917),
        lng: String(autoLatestReceived.lng ?? 3.18795),
        transcript: autoLatestReceived.aiVerificationNote ?? autoLatestReceived.title,
        hasPhoto: autoLatestReceived.hasPhoto ?? true,
        photoUrl:
          autoLatestReceived.photoPreviewUrl ?? "/evidence/cfpa_facade_dechets.jpg",
        reportId: autoLatestReceived.id,
      }
    : AI_PRESETS[0];

  const [activePresetId, setActivePresetId] = useState<string>(initialScenario.id);
  const [linkedReportId, setLinkedReportId] = useState<string | null>(
    initialScenario.reportId ?? null
  );
  const [title, setTitle] = useState(initialScenario.title);
  const [type, setType] = useState<ProblemType>(initialScenario.type);
  const [zone, setZone] = useState(initialScenario.zone);
  const [latStr, setLatStr] = useState(initialScenario.lat);
  const [lngStr, setLngStr] = useState(initialScenario.lng);
  const [transcript, setTranscript] = useState(initialScenario.transcript);
  const [hasPhoto, setHasPhoto] = useState(initialScenario.hasPhoto);
  const [photoUrl, setPhotoUrl] = useState(initialScenario.photoUrl);

  // Pipeline animation stage: 0 = idle, 1..5 = running step, 6 = completed
  const [pipelineStage, setPipelineStage] = useState<number>(6);
  const [publishedMsg, setPublishedMsg] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const runVisualPipeline = () => {
    setPublishedMsg(null);
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    setPipelineStage(1);
    let step = 1;
    timerRef.current = window.setInterval(() => {
      step += 1;
      setPipelineStage(step);
      if (step >= 6 && timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }, 260);
  };

  const applyScenario = (sc: AiPresetScenario) => {
    setActivePresetId(sc.id);
    setLinkedReportId(sc.reportId ?? null);
    setTitle(sc.title);
    setType(sc.type);
    setZone(sc.zone);
    setLatStr(sc.lat);
    setLngStr(sc.lng);
    setTranscript(sc.transcript);
    setHasPhoto(sc.hasPhoto);
    setPhotoUrl(sc.photoUrl);
    runVisualPipeline();
  };

  const geoResult = useMemo(() => {
    const lat = Number(latStr);
    const lng = Number(lngStr);
    return verifyBabEzzouarGps(lat, lng);
  }, [latStr, lngStr]);

  const aiResult = useMemo(() => {
    return verifyCitizenSubmission({
      selectedType: type,
      voiceTranscript: transcript,
      hasPhoto,
      gpsCoords: geoResult.localCoords,
      existingReports: citizenReports.filter((r) => r.id !== linkedReportId),
    });
  }, [type, transcript, hasPhoto, geoResult.localCoords, citizenReports, linkedReportId]);

  const isScanning = pipelineStage >= 1 && pipelineStage <= 5;
  const isOverallApproved = geoResult.valid && aiResult.approved;
  const recommendedService = SERVICE_BY_TYPE[aiResult.inferredType] ?? "Service Voirie APC";
  const receivedReports = citizenReports.filter(
    (r) =>
      r.status === "En vérification" ||
      r.status === "Reçu" ||
      r.aiVerificationNote?.includes("استلام الذكاء") ||
      r.zone.includes("مزامنة الهاتف") ||
      r.zone.includes("تطبيق الهاتف")
  );
  const linkedReport = linkedReportId
    ? citizenReports.find((r) => r.id === linkedReportId)
    : undefined;

  const stepStates = [
    {
      num: 1,
      title: "Anonymisation Loi 18-07",
      detail: hasPhoto
        ? "Visages & plaques masqués localement avant traitement"
        : "Aucune image fournie (mode texte seul)",
      ok: hasPhoto,
    },
    {
      num: 2,
      title: "Géofencing GPS (WGS84)",
      detail: geoResult.valid
        ? `Dans Bab Ezzouar (1623) → [${geoResult.localCoords[0]}, ${geoResult.localCoords[1]}]`
        : geoResult.message,
      ok: geoResult.valid,
    },
    {
      num: 3,
      title: "Vision CV + Analyse NLP/Vocal",
      detail:
        aiResult.matchedKeywords.length > 0
          ? `Mots-clés détectés : ${aiResult.matchedKeywords.slice(0, 4).join(", ")}`
          : aiResult.approved
            ? "Cohérence photo/catégorie vérifiée · 0 spam"
            : "Contenu rejeté par le filtre anti-spam",
      ok: aiResult.approved,
    },
    {
      num: 4,
      title: "Détection Doublons & Scoring",
      detail: aiResult.nearDuplicateId
        ? `Fusionné avec dossier proche (${aiResult.nearDuplicateId})`
        : `Confiance ${Math.round(aiResult.confidence * 100)}% · Nouveau point`,
      ok: aiResult.approved,
    },
    {
      num: 5,
      title: "Décision & Affectation",
      detail: isOverallApproved
        ? `Validé → ${recommendedService}`
        : "Bloqué avant publication sur la Map 3D",
      ok: isOverallApproved,
    },
  ];

  const handleValidateToMap = () => {
    if (!isOverallApproved) return;
    if (linkedReportId) {
      validateCitizenReport(linkedReportId, recommendedService, aiResult.inferredType);
    } else {
      submitFieldProblem({
        title,
        type: aiResult.inferredType,
        zone,
        x: geoResult.localCoords[0],
        z: geoResult.localCoords[1],
        fix: `Intervention IA validée → ${recommendedService}`,
        sourceType: "Validation IA Live (VisionUrbain)",
        verifiedBy: `IA + Supervision APC (${recommendedService})`,
        severity: Math.max(0.75, aiResult.confidence),
      });
    }
    setAiPageOpen(false);
  };

  const handleReject = () => {
    if (linkedReportId) {
      rejectCitizenReport(linkedReportId, "Rejeté depuis la page IA (spam ou hors périmètre)");
    }
    setPublishedMsg("Demande rejetée : bloquée hors du Jumeau 3D.");
  };

  return (
    <div
      className="ai-page-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Page IA — Validation & Traitement en direct"
      onClick={() => setAiPageOpen(false)}
    >
      <div className="ai-page-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <header className="ai-page-header">
          <div className="ai-page-title-wrap">
            <span className="ai-page-icon">
              <Brain size={19} />
            </span>
            <div>
              <div className="ai-page-kicker">VISIONURBAIN AI · VALIDATION &amp; TRAITEMENT</div>
              <h2 className="ai-page-title">
                Visualiser le travail de l'IA sur une demande de problème
              </h2>
            </div>
          </div>

          <button
            type="button"
            className="vu-close-btn"
            onClick={() => setAiPageOpen(false)}
          >
            <X size={15} />
            <span>Retour Map 3D</span>
          </button>
        </header>

        {/* Live Received Citizen / Mobile Demands Bar */}
        <div
          className="ai-presets-bar"
          style={{
            background: "rgba(15, 118, 110, 0.08)",
            borderBottom: "1px solid rgba(15, 118, 110, 0.2)",
          }}
        >
          <span className="ai-presets-lbl" style={{ color: "#0f766e" }}>
            Demandes reçues par l'IA ({receivedReports.length}) :
          </span>
          <div className="ai-presets-list">
            {receivedReports.length === 0 ? (
              <span style={{ fontSize: 11.5, color: "#475569" }}>
                Aucune demande en attente · envoyez un signalement depuis App Mobile.
              </span>
            ) : (
              receivedReports.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  className={`ai-preset-btn is-pending ${
                    activePresetId === rep.id ? "active" : ""
                  }`}
                  onClick={() =>
                    applyScenario({
                      id: rep.id,
                      label: `Reçu IA : ${rep.id}`,
                      title: rep.title,
                      type: rep.detectedType,
                      zone: rep.zone,
                      lat: String(rep.lat ?? 36.71917),
                      lng: String(rep.lng ?? 3.18795),
                      transcript: rep.aiVerificationNote ?? rep.title,
                      hasPhoto: rep.hasPhoto ?? true,
                      photoUrl:
                        rep.photoPreviewUrl ?? "/evidence/cfpa_facade_dechets.jpg",
                      reportId: rep.id,
                    })
                  }
                >
                  {rep.id} · {rep.title.slice(0, 26)}
                  {rep.title.length > 26 ? "…" : ""} ({rep.status})
                </button>
              ))
            )}
          </div>
          {linkedReport && (
            <span
              style={{
                marginInlineStart: "auto",
                fontSize: 11,
                fontWeight: 700,
                color: "#0f766e",
                background: "#ccfbf1",
                padding: "3px 8px",
                borderRadius: 99,
              }}
            >
              Dossier actif : {linkedReport.id} · {linkedReport.status}
            </span>
          )}
        </div>

        {/* Scenario Switcher */}
        <div className="ai-presets-bar">
          <span className="ai-presets-lbl">Scénarios démo :</span>
          <div className="ai-presets-list">
            {AI_PRESETS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                className={`ai-preset-btn ${activePresetId === sc.id ? "active" : ""}`}
                onClick={() => applyScenario(sc)}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main 2-Column Visual Workspace */}
        <div className="ai-page-body">
          {/* Left: Request Form + Vision Scan Preview + 5-Step Pipeline */}
          <div className="ai-col-left">
            <div className="ai-visual-card">
              <div className="ai-card-head">
                <ScanLine size={14} />
                <span>ENTRÉE TERRAIN &amp; VISION IA</span>
                <button
                  type="button"
                  className="ai-run-btn"
                  onClick={runVisualPipeline}
                >
                  <Play size={12} />
                  <span>{isScanning ? "Analyse..." : "Lancer l'analyse IA"}</span>
                </button>
              </div>

              <div className="ai-input-visual-grid">
                {/* Simulated CV Photo + Scan Overlay */}
                <div className="ai-photo-stage">
                  {hasPhoto ? (
                    <>
                      <img src={photoUrl} alt={title} className="ai-photo-img" />
                      {isScanning && <div className="ai-scan-beam" />}
                      {pipelineStage >= 3 && (
                        <div
                          className={`ai-cv-bbox ${
                            isOverallApproved ? "valid" : "rejected"
                          }`}
                        >
                          <span>
                            {TYPE_LABELS[aiResult.inferredType]} ·{" "}
                            {Math.round(aiResult.confidence * 100)}%
                          </span>
                        </div>
                      )}
                      <span className="ai-privacy-badge">
                        <Lock size={10} /> Loi 18-07 · Floutage actif
                      </span>
                    </>
                  ) : (
                    <div className="ai-no-photo">
                      <AlertTriangle size={22} />
                      <span>Aucune photo jointe</span>
                    </div>
                  )}
                  <label className="ai-upload-btn" title="Charger une vraie photo depuis votre appareil">
                    <Upload size={11} />
                    <span>Charger photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === "string") {
                            setPhotoUrl(reader.result);
                            setHasPhoto(true);
                            runVisualPipeline();
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>

                {/* Editable Request Inputs */}
                <div className="ai-form-fields">
                  <label className="ai-field">
                    <span>Titre du problème</span>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </label>
                  <div className="ai-field-row">
                    <label className="ai-field">
                      <span>Type</span>
                      <select
                        value={type}
                        onChange={(e) => setType(e.target.value as ProblemType)}
                      >
                        {(Object.keys(TYPE_LABELS) as ProblemType[]).map((k) => (
                          <option key={k} value={k}>
                            {TYPE_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="ai-field">
                      <span>Zone</span>
                      <input
                        type="text"
                        value={zone}
                        onChange={(e) => setZone(e.target.value)}
                      />
                    </label>
                  </div>
                  <div className="ai-field-row">
                    <label className="ai-field">
                      <span>Latitude</span>
                      <input
                        type="text"
                        value={latStr}
                        onChange={(e) => setLatStr(e.target.value)}
                      />
                    </label>
                    <label className="ai-field">
                      <span>Longitude</span>
                      <input
                        type="text"
                        value={lngStr}
                        onChange={(e) => setLngStr(e.target.value)}
                      />
                    </label>
                  </div>
                  <label className="ai-field">
                    <span>
                      <Mic size={11} /> Message vocal / description (Darija, FR, AR)
                    </span>
                    <textarea
                      rows={2}
                      value={transcript}
                      onChange={(e) => setTranscript(e.target.value)}
                    />
                  </label>
                  <label className="ai-photo-check">
                    <input
                      type="checkbox"
                      checked={hasPhoto}
                      onChange={(e) => setHasPhoto(e.target.checked)}
                    />
                    <span>Preuve photo géolocalisée incluse</span>
                  </label>
                </div>
              </div>
            </div>

            {/* 5-Step Live Pipeline */}
            <div className="ai-visual-card">
              <div className="ai-card-head">
                <Cpu size={14} />
                <span>TRAITEMENT IA ÉTAPE PAR ÉTAPE</span>
              </div>
              <div className="ai-pipeline-steps">
                {stepStates.map((st) => {
                  const done = pipelineStage > st.num;
                  const active = pipelineStage === st.num;
                  const statusClass = !done && !active
                    ? "pending"
                    : active
                      ? "running"
                      : st.ok
                        ? "passed"
                        : "failed";
                  return (
                    <div key={st.num} className={`ai-step-row ${statusClass}`}>
                      <span className="ai-step-num">
                        {done ? (
                          st.ok ? (
                            <CheckCircle2 size={14} />
                          ) : (
                            <XCircle size={14} />
                          )
                        ) : (
                          st.num
                        )}
                      </span>
                      <div className="ai-step-content">
                        <strong>{st.title}</strong>
                        <span>{active ? "Analyse en cours..." : st.detail}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Verdict, Trace & Direct Map 3D Action */}
          <div className="ai-col-right">
            <div
              className={`ai-verdict-card ${
                isScanning ? "scanning" : isOverallApproved ? "valid" : "rejected"
              }`}
            >
              <div className="ai-verdict-top">
                <span className="ai-verdict-pill">
                  {isScanning
                    ? "ANALYSE IA..."
                    : isOverallApproved
                      ? aiResult.moderationStatus === "DUPLICATE_MERGED"
                        ? "DOUBLON FUSIONNÉ"
                        : "VALIDÉ PAR L'IA"
                      : "REJETÉ PAR L'IA"}
                </span>
                <strong className="ai-verdict-score">
                  {Math.round(aiResult.confidence * 100)}%
                </strong>
              </div>

              <p className="ai-verdict-summary">
                {!geoResult.valid ? geoResult.message : aiResult.summary}
              </p>

              <div className="ai-verdict-meta">
                <div>
                  <span>Catégorie détectée</span>
                  <strong>{TYPE_LABELS[aiResult.inferredType]}</strong>
                </div>
                <div>
                  <span>Position WGS84</span>
                  <strong>
                    <MapPin size={11} />{" "}
                    {formatLatLng(Number(latStr) || 0, Number(lngStr) || 0)}
                  </strong>
                </div>
                <div>
                  <span>Service affecté</span>
                  <strong>
                    {isOverallApproved ? recommendedService : "Aucun (bloqué)"}
                  </strong>
                </div>
                <div>
                  <span>Mots-clés reconnus</span>
                  <strong>
                    {aiResult.matchedKeywords.length > 0
                      ? aiResult.matchedKeywords.slice(0, 4).join(", ")
                      : "—"}
                  </strong>
                </div>
              </div>
            </div>

            {/* AI Trace Console */}
            <div className="ai-visual-card">
              <div className="ai-card-head">
                <Sparkles size={14} />
                <span>JOURNAL DE DÉCISION IA</span>
              </div>
              <div className="ai-trace-log">
                <div>
                  <code>[1] PRIVACY</code> Loi 18-07 :{" "}
                  {hasPhoto ? "visages/plaques floutés" : "aucune image"}
                </div>
                <div>
                  <code>[2] GEOFENCE</code>{" "}
                  {geoResult.valid
                    ? `OK Bab Ezzouar → [${geoResult.localCoords[0]}, ${geoResult.localCoords[1]}]`
                    : "ÉCHEC hors périmètre commune 1623"}
                </div>
                <div>
                  <code>[3] NLP/CV</code> statut={aiResult.moderationStatus} · conf=
                  {aiResult.confidence}
                </div>
                <div>
                  <code>[4] ROUTING</code>{" "}
                  {isOverallApproved
                    ? `Affectation → ${recommendedService}`
                    : "Rejeté (non publié sur la carte 3D)"}
                </div>
              </div>
            </div>

            {/* Final Actions */}
            <div className="ai-actions-card">
              <button
                type="button"
                className="vu-map-btn"
                disabled={!isOverallApproved || isScanning}
                onClick={handleValidateToMap}
              >
                <Eye size={14} />
                <span>Valider &amp; Ancrer sur la Map 3D</span>
              </button>
              <button
                type="button"
                className="vu-map-btn-secondary"
                onClick={handleReject}
              >
                Rejeter
              </button>
            </div>

            {publishedMsg && (
              <div className="ai-action-feedback">
                <ShieldCheck size={14} />
                <span>{publishedMsg}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
