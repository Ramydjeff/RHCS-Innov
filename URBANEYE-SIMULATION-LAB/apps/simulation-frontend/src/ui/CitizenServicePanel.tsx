import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Brain,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
  ThumbsUp,
  Upload,
  UserCheck,
  XCircle,
} from "lucide-react";
import { formatLatLng, verifyBabEzzouarGps } from "../geospatial/GeoReference";
import { verifyCitizenSubmission } from "../madina/CitizenAiVerifier";
import type {
  CitizenReportStatus,
  MunicipalServiceName,
  ProblemType,
} from "../madina/types";
import { useUrbanStore } from "../store/useUrbanStore";
import { MobileAppPrototype } from "./MobileAppPrototype";

const LIFECYCLE_STAGES: CitizenReportStatus[] = [
  "Reçu",
  "En vérification",
  "Validé",
  "Affecté",
  "Intervention planifiée",
  "En cours",
  "Résolu",
];

const SERVICES: MunicipalServiceName[] = [
  "Service Voirie APC",
  "Régie Propreté Netcom",
  "ERMA Éclairage",
  "SEAAL / Réseaux",
  "Service Espaces Verts",
];

const CATEGORIES: { value: ProblemType; label: string; defaultService: MunicipalServiceName }[] = [
  { value: "pothole", label: "Voirie · Nid-de-poule / chaussée", defaultService: "Service Voirie APC" },
  { value: "overflowing_bin", label: "Propreté · Poubelle / débordement", defaultService: "Régie Propreté Netcom" },
  { value: "broken_streetlight", label: "Éclairage · Candélabre éteint", defaultService: "ERMA Éclairage" },
  { value: "broken_sidewalk", label: "Trottoir / accessibilité PMR", defaultService: "Service Voirie APC" },
  { value: "missing_school_crosswalk", label: "Sécurité · Passage piéton école", defaultService: "Service Voirie APC" },
  { value: "litter", label: "Dépôt sauvage / gravats", defaultService: "Régie Propreté Netcom" },
  { value: "missing_green_buffer", label: "Espace public / végétation", defaultService: "Service Espaces Verts" },
];

export function CitizenServicePanel() {
  const citizenReports = useUrbanStore((state) => state.citizenReports);
  const notifications = useUrbanStore((state) => state.notifications);
  const addCitizenReport = useUrbanStore((state) => state.addCitizenReport);
  const validateCitizenReport = useUrbanStore(
    (state) => state.validateCitizenReport
  );
  const advanceCitizenReport = useUrbanStore(
    (state) => state.advanceCitizenReport
  );
  const rejectCitizenReport = useUrbanStore(
    (state) => state.rejectCitizenReport
  );
  const confirmCitizenReport = useUrbanStore(
    (state) => state.confirmCitizenReport
  );
  const markNotificationRead = useUrbanStore(
    (state) => state.markNotificationRead
  );
  const markAllNotificationsRead = useUrbanStore(
    (state) => state.markAllNotificationsRead
  );
  const goToGpsDirect = useUrbanStore((state) => state.goToGpsDirect);
  const mode = useUrbanStore((state) => state.citizenSubTab);
  const setMode = useUrbanStore((state) => state.setCitizenSubTab);
  const setAiFocusedReportId = useUrbanStore(
    (state) => state.setAiFocusedReportId
  );
  const setAiPageOpen = useUrbanStore((state) => state.setAiPageOpen);

  const [adminFilter, setAdminFilter] = useState<"all" | "pending">("all");
  const [confirmedIds, setConfirmedIds] = useState<Record<string, boolean>>({});
  const [selectedType, setSelectedType] = useState<ProblemType>("pothole");
  const [title, setTitle] = useState("Nid-de-poule signalé devant arrêt Cité 8 Mai");
  const [zone, setZone] = useState("Rue Centrale Cité 8 Mai");
  const [gpsLat, setGpsLat] = useState("36.71950");
  const [gpsLng, setGpsLng] = useState("3.18910");
  const [voiceText, setVoiceText] = useState(
    "Kayen trou kbir f triq gdam Cité 8 Mai, route cassée dangereuse."
  );
  const [hasPhoto, setHasPhoto] = useState(true);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [aiPreview, setAiPreview] = useState<ReturnType<
    typeof verifyCitizenSubmission
  > | null>(null);

  const [serviceChoice, setServiceChoice] = useState<
    Record<string, MunicipalServiceName>
  >({});

  const handleAnalyze = () => {
    const lat = Number(gpsLat);
    const lng = Number(gpsLng);
    const geoCheck = verifyBabEzzouarGps(lat, lng);
    if (!geoCheck.valid) {
      setGpsError(geoCheck.message);
      return;
    }
    setGpsError(null);
    const res = verifyCitizenSubmission({
      selectedType,
      voiceTranscript: voiceText,
      hasPhoto,
      gpsCoords: geoCheck.localCoords,
      existingReports: citizenReports,
    });
    setAiPreview(res);
  };

  const handleSendToAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(gpsLat);
    const lng = Number(gpsLng);
    const geoCheck = verifyBabEzzouarGps(lat, lng);
    if (!geoCheck.valid) {
      setGpsError(geoCheck.message);
      return;
    }
    setGpsError(null);
    const res =
      aiPreview ??
      verifyCitizenSubmission({
        selectedType,
        voiceTranscript: voiceText,
        hasPhoto,
        gpsCoords: geoCheck.localCoords,
        existingReports: citizenReports,
      });

    addCitizenReport({
      title: title.trim() || "Signalement citoyen Bab Ezzouar",
      detectedType: res.inferredType,
      zone,
      coordinates: geoCheck.localCoords,
      lat: geoCheck.lat,
      lng: geoCheck.lng,
      anonymized: true,
      hasPhoto,
      photoPreviewUrl: photoPreviewUrl ?? undefined,
      gpsAccuracyM: 4,
      aiConfidence: res.confidence,
      aiVerificationNote: res.summary,
      voiceNote: {
        durationSec: 5,
        transcript: voiceText,
        lang: "darija",
        moderationStatus: res.moderationStatus,
        matchedKeywords: res.matchedKeywords,
      },
    });
    setMode("admin");
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const pendingAdminReports = citizenReports.filter(
    (r) => r.status === "En vérification" || r.status === "Reçu"
  );
  const visibleAdminReports =
    adminFilter === "pending" ? pendingAdminReports : citizenReports;

  return (
    <div className="tab-pane">
      {/* Sub-mode switch: App Mobile v2 · Administration · Formulaire · Notifications */}
      <div className="sub-tabs">
        <button
          type="button"
          className={`sub-tab ${mode === "mobile" ? "active" : ""}`}
          onClick={() => setMode("mobile")}
        >
          <Smartphone size={12} style={{ marginInlineEnd: 4, verticalAlign: -2 }} />
          App Mobile
        </button>
        <button
          type="button"
          className={`sub-tab ${mode === "admin" ? "active" : ""}`}
          onClick={() => setMode("admin")}
        >
          Admin ({citizenReports.length})
        </button>
        <button
          type="button"
          className={`sub-tab ${mode === "citizen" ? "active" : ""}`}
          onClick={() => setMode("citizen")}
        >
          Signaler
        </button>
        <button
          type="button"
          className={`sub-tab ${mode === "notifications" ? "active" : ""}`}
          onClick={() => setMode("notifications")}
        >
          Alertes ({unreadCount})
        </button>
      </div>

      {mode === "mobile" ? (
        <MobileAppPrototype embedded />
      ) : mode === "notifications" ? (
        <div className="plan-list">
          <div className="micro-note notifications-bar">
            <span>
              <Bell size={12} className="micro-note-inline-icon" />
              <strong>Notifications &amp; annonces</strong> ({unreadCount} non lue(s))
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                className="gps-link-btn"
                onClick={markAllNotificationsRead}
              >
                Tout marquer lu
              </button>
            )}
          </div>
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`incident-card ${n.read ? "notification-card-read" : ""}`}
              onClick={() => markNotificationRead(n.id)}
            >
              <div className="incident-top">
                <span className="asset-id-chip">{n.kind.toUpperCase()}</span>
                <span className="spec-key">{n.timestamp}</span>
              </div>
              <div className="incident-title">{n.title}</div>
              <div className="incident-meta">
                <span>{n.message}</span>
              </div>
            </div>
          ))}
        </div>
      ) : mode === "citizen" ? (
        <form className="intel-card" onSubmit={handleSendToAdmin}>
          <div className="intel-head">
            <Sparkles size={13} />
            <span>BRIQUE 2 · SIGNALEMENT CITOYEN (LOI 18-07)</span>
          </div>

          <label className="field-lbl">
            Catégorie du problème
            <select
              className="filter-select"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as ProblemType)}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field-lbl">
            Titre court / repère
            <input
              type="text"
              className="field-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>

          <div className="field-row-2">
            <label className="field-lbl">
              Latitude GPS
              <input
                type="text"
                className="field-input"
                value={gpsLat}
                onChange={(e) => setGpsLat(e.target.value)}
              />
            </label>
            <label className="field-lbl">
              Longitude GPS
              <input
                type="text"
                className="field-input"
                value={gpsLng}
                onChange={(e) => setGpsLng(e.target.value)}
              />
            </label>
          </div>

          <label className="field-lbl">
            Quartier / Adresse
            <input
              type="text"
              className="field-input"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
            />
          </label>

          <label className="field-lbl">
            Description / Transcription vocale (FR / AR / Darija)
            <textarea
              className="field-input field-textarea"
              value={voiceText}
              onChange={(e) => setVoiceText(e.target.value)}
            />
          </label>

          <div className="inspector-actions">
            <label className="btn-charcoal-sm" style={{ cursor: "pointer" }}>
              <Upload size={12} />
              <span>{photoPreviewUrl ? "Photo chargée" : "Joindre photo"}</span>
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setHasPhoto(true);
                  setPhotoPreviewUrl(URL.createObjectURL(file));
                }}
              />
            </label>
            <button
              type="button"
              className="btn-charcoal-sm"
              onClick={handleAnalyze}
            >
              <Sparkles size={12} />
              <span>Analyser par IA</span>
            </button>
          </div>

          {gpsError && (
            <div className="gps-ai-banner rejected">
              <AlertTriangle size={14} />
              <span>{gpsError}</span>
            </div>
          )}

          {aiPreview && (
            <div
              className={`gps-ai-banner ${
                aiPreview.approved ? "valid" : "rejected"
              }`}
            >
              <ShieldCheck size={14} />
              <span>
                {aiPreview.summary} (Garde-fou : décision finale humaine)
              </span>
            </div>
          )}

          <button type="submit" className="btn-burgundy-sm full-width-btn">
            <CheckCircle2 size={13} />
            <span>Transmettre le dossier à la Commune</span>
          </button>
        </form>
      ) : (
        <div className="plan-list">
          <div className="micro-note">
            <UserCheck size={12} style={{ verticalAlign: -2, marginInlineEnd: 4 }} />
            <strong>Garde-fou humain :</strong> toutes les demandes envoyées depuis
            l’App Mobile sont reçues ici par l’IA pour validation, affectation 3D ou rejet.
          </div>

          <div className="sub-tabs" style={{ marginBottom: 6 }}>
            <button
              type="button"
              className={`sub-tab ${adminFilter === "pending" ? "active" : ""}`}
              onClick={() => setAdminFilter("pending")}
            >
              En attente / Reçus IA ({pendingAdminReports.length})
            </button>
            <button
              type="button"
              className={`sub-tab ${adminFilter === "all" ? "active" : ""}`}
              onClick={() => setAdminFilter("all")}
            >
              Tous ({citizenReports.length})
            </button>
          </div>

          {visibleAdminReports.map((rep) => {
            const stageIdx = LIFECYCLE_STAGES.indexOf(rep.status);
            const selectedSvc =
              serviceChoice[rep.id] ??
              rep.assignedService ??
              CATEGORIES.find((c) => c.value === rep.detectedType)
                ?.defaultService ??
              "Service Voirie APC";
            const isRejected = rep.status === "Rejeté";
            const isResolved = rep.status === "Résolu";
            const alreadyConfirmed = Boolean(confirmedIds[rep.id]);

            return (
              <div key={rep.id} className="incident-card">
                <div className="incident-top">
                  <button
                    type="button"
                    className="incident-asset-link"
                    onClick={() => {
                      if (rep.lat && rep.lng) {
                        goToGpsDirect(rep.lat, rep.lng, rep.title);
                      }
                    }}
                  >
                    <MapPin size={11} style={{ marginInlineEnd: 3, verticalAlign: -1 }} />
                    {rep.id}
                  </button>
                  <span
                    className={`status-pill ${
                      isRejected
                        ? "status-critical"
                        : isResolved
                          ? "status-operational"
                          : "status-warning"
                    }`}
                  >
                    {rep.status}
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    marginTop: 4,
                  }}
                >
                  {rep.photoPreviewUrl && (
                    <img
                      src={rep.photoPreviewUrl}
                      alt={rep.title}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 8,
                        objectFit: "cover",
                        flexShrink: 0,
                      }}
                    />
                  )}
                  <div className="incident-title" style={{ marginTop: 0 }}>
                    {rep.title}
                  </div>
                </div>

                {/* 7-step lifecycle bar */}
                {!isRejected && (
                  <div
                    className="lifecycle-bar"
                    aria-label="Cycle 7 étapes"
                  >
                    {LIFECYCLE_STAGES.map((st, idx) => (
                      <span
                        key={st}
                        title={st}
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
                )}

                <div className="incident-meta">
                  <span>
                    {rep.zone} ·{" "}
                    {rep.lat && rep.lng ? formatLatLng(rep.lat, rep.lng) : ""}
                  </span>
                  {rep.aiVerificationNote && (
                    <span className="verified-source-line">
                      IA : {rep.aiVerificationNote}
                    </span>
                  )}
                  {rep.humanNote && <span>Admin : {rep.humanNote}</span>}
                  <span>
                    Service : <strong>{rep.assignedService ?? "À affecter"}</strong>{" "}
                    · {rep.followersCount ?? 1} habitant(s) abonné(s)
                  </span>
                </div>

                {!rep.humanValidated && !isRejected && (
                  <div className="incident-validation-box">
                    <select
                      className="filter-select"
                      style={{ marginBottom: 0 }}
                      value={selectedSvc === "À affecter" ? "Service Voirie APC" : selectedSvc}
                      onChange={(e) =>
                        setServiceChoice((prev) => ({
                          ...prev,
                          [rep.id]: e.target.value as MunicipalServiceName,
                        }))
                      }
                    >
                      {SERVICES.map((svc) => (
                        <option key={svc} value={svc}>
                          {svc}
                        </option>
                      ))}
                    </select>
                    <div className="incident-actions">
                      <button
                        type="button"
                        className="btn-burgundy-sm"
                        onClick={() =>
                          validateCitizenReport(
                            rep.id,
                            selectedSvc === "À affecter"
                              ? "Service Voirie APC"
                              : selectedSvc
                          )
                        }
                      >
                        <CheckCircle2 size={12} />
                        <span>Valider &amp; Carte 3D</span>
                      </button>
                      <button
                        type="button"
                        className="btn-charcoal-sm"
                        onClick={() =>
                          rejectCitizenReport(rep.id, "Hors compétence / doublon non confirmé")
                        }
                      >
                        <XCircle size={12} />
                        <span>Rejeter</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="inspector-actions">
                  <button
                    type="button"
                    className="btn-charcoal-sm"
                    onClick={() => {
                      setAiFocusedReportId(rep.id);
                      setAiPageOpen(true);
                    }}
                    title="Ouvrir cette demande dans Page IA"
                  >
                    <Brain size={12} />
                    <span>Page IA</span>
                  </button>
                  <button
                    type="button"
                    className="btn-charcoal-sm"
                    disabled={alreadyConfirmed}
                    onClick={() => {
                      confirmCitizenReport(rep.id);
                      setConfirmedIds((prev) => ({ ...prev, [rep.id]: true }));
                    }}
                  >
                    <ThumbsUp size={12} />
                    <span>
                      {alreadyConfirmed
                        ? `Confirmé (${rep.followersCount ?? 1})`
                        : `Confirmer (+1) · ${rep.followersCount ?? 1}`}
                    </span>
                  </button>
                  {rep.humanValidated && !isResolved && !isRejected && (
                    <button
                      type="button"
                      className="btn-burgundy-sm"
                      onClick={() =>
                        advanceCitizenReport(
                          rep.id,
                          "Intervention clôturée et vérifiée sur place."
                        )
                      }
                    >
                      <span>
                        {rep.status === "En cours" ? "Clôturer (Résolu)" : "Étape suivante"}
                      </span>
                      <ArrowRight size={12} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
