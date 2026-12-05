import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  MapPin,
  Mic,
  ShieldCheck,
  Sparkles,
  Square,
  Upload,
} from "lucide-react";
import { verifyCitizenSubmission } from "../madina/CitizenAiVerifier";
import type { ProblemType, UiLang } from "../madina/types";
import { useUrbanStore } from "../store/useUrbanStore";

interface ReportTemplate {
  type: ProblemType;
  label: string;
  zone: string;
  coords: [number, number];
  sampleVoice: { lang: UiLang | "darija"; text: string; durationSec: number };
}

const REPORT_TEMPLATES: ReportTemplate[] = [
  {
    type: "missing_school_crosswalk",
    label: "Passage piéton absent devant école",
    zone: "École Primaire (ROAD-006)",
    coords: [-42, 85],
    sampleVoice: {
      lang: "darija",
      text: "Salam, hna gdam l'école makach passage piéton w l'tomobilat yajrou bzzaf 3la drari.",
      durationSec: 6,
    },
  },
  {
    type: "chaotic_speedbumps",
    label: "Dos-d'âne (« doudane ») posés au hasard",
    zone: "Boulevard Central (ROAD-001)",
    coords: [42, 0],
    sampleVoice: {
      lang: "darija",
      text: "Kayen 4 doudane random hna f triq bla peinture, tkassar l'tomobilat w tdir bouchon.",
      durationSec: 5,
    },
  },
  {
    type: "pothole",
    label: "Route cassée / nid-de-poule profond",
    zone: "Rue du Pôle Est (ROAD-004)",
    coords: [85, -24],
    sampleVoice: {
      lang: "fr",
      text: "Grosse route cassée et nid-de-poule devant le pôle est, très dangereux pour les bus et motos.",
      durationSec: 5,
    },
  },
  {
    type: "broken_sidewalk",
    label: "Trottoir cassé (PMR bloqué)",
    zone: "Axe Bibliothèque",
    coords: [-22, -8],
    sampleVoice: {
      lang: "fr",
      text: "Le trottoir est complètement cassé devant la bibliothèque, impossible de passer en fauteuil roulant.",
      durationSec: 6,
    },
  },
  {
    type: "badly_placed_bin",
    label: "Bacs encombrant l'entrée",
    zone: "Daïra / Bibliothèque",
    coords: [-12, -10.5],
    sampleVoice: {
      lang: "ar",
      text: "حاويات النفايات موضوعة مباشرة أمام مدخل المكتبة والدائرة وتعيق المرور.",
      durationSec: 5,
    },
  },
  {
    type: "broken_streetlight",
    label: "Candélabres éteints la nuit",
    zone: "Avenue ALN Sud",
    coords: [-9.5, 42],
    sampleVoice: {
      lang: "fr",
      text: "L'éclairage public est éteint avenue ALN Sud, la rue est toute sombre le soir.",
      durationSec: 4,
    },
  },
];

export function CitizenAppPanel() {
  const citizenReports = useUrbanStore((state) => state.citizenReports);
  const problems = useUrbanStore((state) => state.problems);
  const addCitizenReport = useUrbanStore((state) => state.addCitizenReport);
  const advanceCitizenReport = useUrbanStore(
    (state) => state.advanceCitizenReport
  );
  const setFocusedProblemId = useUrbanStore(
    (state) => state.setFocusedProblemId
  );
  const setDemoCameraTarget = useUrbanStore(
    (state) => state.setDemoCameraTarget
  );

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [hasPhoto, setHasPhoto] = useState(true);
  const [voiceText, setVoiceText] = useState(
    REPORT_TEMPLATES[0].sampleVoice.text
  );
  const [voiceLang, setVoiceLang] = useState<UiLang | "darija">(
    REPORT_TEMPLATES[0].sampleVoice.lang
  );
  const [voiceDurationSec, setVoiceDurationSec] = useState(
    REPORT_TEMPLATES[0].sampleVoice.durationSec
  );
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [micStatusNote, setMicStatusNote] = useState<string | null>(null);
  const [gpsJitter, setGpsJitter] = useState<[number, number]>([0, 0]);
  const [aiVerifiedPreview, setAiVerifiedPreview] = useState<ReturnType<
    typeof verifyCitizenSubmission
  > | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordStartRef = useRef<number>(0);

  const tpl = REPORT_TEMPLATES[selectedIdx];
  const exactCoords: [number, number] = [
    Number((tpl.coords[0] + gpsJitter[0]).toFixed(1)),
    Number((tpl.coords[1] + gpsJitter[1]).toFixed(1)),
  ];

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
      if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
    };
  }, [photoPreviewUrl, recordedAudioUrl]);

  const handleSelectScenario = (idx: number) => {
    const next = REPORT_TEMPLATES[idx];
    setSelectedIdx(idx);
    setVoiceText(next.sampleVoice.text);
    setVoiceLang(next.sampleVoice.lang);
    setVoiceDurationSec(next.sampleVoice.durationSec);
    setGpsJitter([0, 0]);
    setAiVerifiedPreview(null);
    setMicStatusNote(null);
  };

  const handleStartStopVoice = async () => {
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setMicStatusNote(
        "Micro indisponible ici : utilisation de la note vocale de démonstration."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recordStartRef.current = Date.now();

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        const dur = Math.max(
          1,
          Math.round((Date.now() - recordStartRef.current) / 1000)
        );
        setRecordedAudioUrl(url);
        setVoiceDurationSec(dur);
        setMicStatusNote(`Vocal enregistré (${dur}s) — prêt pour vérification IA.`);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setMicStatusNote("Enregistrement vocal en cours... parlez puis cliquez Stop.");
    } catch {
      setMicStatusNote(
        "Permission micro refusée : vous pouvez tester ou éditer le vocal simulé ci-dessous."
      );
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPhotoPreviewUrl(url);
    setHasPhoto(true);
    setAiVerifiedPreview(null);
  };

  const runAiCheck = () => {
    const res = verifyCitizenSubmission({
      selectedType: tpl.type,
      voiceTranscript: voiceText,
      hasPhoto,
      gpsCoords: exactCoords,
      existingReports: citizenReports,
    });
    setAiVerifiedPreview(res);
    return res;
  };

  const handleSendToMunicipality = () => {
    const check = runAiCheck();
    addCitizenReport({
      title: tpl.label,
      detectedType: check.inferredType,
      zone: tpl.zone,
      coordinates: exactCoords,
      anonymized: true,
      hasPhoto,
      gpsAccuracyM: 3.2,
      aiConfidence: check.confidence,
      aiVerificationNote: check.summary,
      voiceNote: {
        durationSec: voiceDurationSec,
        transcript: voiceText.trim() || tpl.sampleVoice.text,
        lang: voiceLang,
        audioUrl: recordedAudioUrl ?? undefined,
        moderationStatus: check.moderationStatus,
        matchedKeywords: check.matchedKeywords,
      },
    });
  };

  return (
    <div className="tab-pane">
      {/* Interactive Mobile Prototype Shell */}
      <div className="mobile-proto-frame">
        <div className="mobile-proto-notch">
          <span>MADINA TWIN MOBILE</span>
          <span className="mono-badge">GPS LOCK · LOI 18-07</span>
        </div>

        <div className="mobile-proto-body">
          <label className="mobile-field-label">
            1. Problème observé (Bab Ezzouar)
          </label>
          <select
            className="filter-select"
            value={selectedIdx}
            onChange={(e) => handleSelectScenario(Number(e.target.value))}
          >
            {REPORT_TEMPLATES.map((t, i) => (
              <option key={t.type} value={i}>
                {t.label} · {t.zone}
              </option>
            ))}
          </select>

          {/* Step 2: Photo + GPS Exact */}
          <div className="mobile-capture-row">
            <label className="btn-charcoal-sm mobile-upload-btn">
              <Upload size={11} />
              <span>{photoPreviewUrl ? "Changer photo" : "Photo locale"}</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={handlePhotoUpload}
              />
            </label>
            <button
              type="button"
              className="btn-charcoal-sm"
              onClick={() =>
                setGpsJitter([
                  Number(((Math.random() - 0.5) * 4).toFixed(1)),
                  Number(((Math.random() - 0.5) * 4).toFixed(1)),
                ])
              }
            >
              <MapPin size={11} />
              <span>GPS: [{exactCoords.join(", ")}]</span>
            </button>
          </div>

          {photoPreviewUrl ? (
            <div className="mobile-photo-preview">
              <img src={photoPreviewUrl} alt="Aperçu capture citoyenne" />
              <span className="photo-blur-pill">
                <ShieldCheck size={10} /> Visages &amp; plaques floutés (Loi 18-07)
              </span>
            </div>
          ) : (
            <div className="mobile-gps-note">
              <Camera size={11} />
              <span>
                Capture simulée prête ({tpl.zone}) · Précision GPS ±3,2 m (ancre Map 3D)
              </span>
            </div>
          )}

          {/* Step 3: Voice Note Recorder + AI Content Check */}
          <div className="mobile-voice-box">
            <div className="mobile-voice-head">
              <label className="mobile-field-label">
                2. Message Vocal Citoyen (Darija / FR / AR)
              </label>
              <button
                type="button"
                className={`mic-btn ${isRecording ? "recording" : ""}`}
                onClick={handleStartStopVoice}
              >
                {isRecording ? <Square size={10} /> : <Mic size={11} />}
                <span>{isRecording ? "Stop" : "Micro"}</span>
              </button>
            </div>

            <textarea
              className="mobile-voice-textarea"
              rows={2}
              value={voiceText}
              onChange={(e) => {
                setVoiceText(e.target.value);
                setAiVerifiedPreview(null);
              }}
              placeholder="Décrivez ou dictez le problème (ex: passage piéton absent devant école...)"
            />

            <div className="mobile-voice-meta">
              <span>Durée : {voiceDurationSec}s · Langue : {voiceLang.toUpperCase()}</span>
              {recordedAudioUrl && (
                <audio controls src={recordedAudioUrl} className="mobile-audio-player" />
              )}
            </div>
            {micStatusNote && <div className="micro-note">{micStatusNote}</div>}
          </div>

          {/* Step 4: Verify Content by AI + Send to Municipality 3D */}
          <div className="mobile-action-pair">
            <button
              type="button"
              className="btn-charcoal-sm"
              onClick={runAiCheck}
            >
              <Sparkles size={11} />
              <span>Vérifier par IA</span>
            </button>
            <button
              type="button"
              className="btn-burgundy-sm"
              onClick={handleSendToMunicipality}
            >
              <MapPin size={11} />
              <span>Envoyer à la Mairie (3D)</span>
            </button>
          </div>

          {aiVerifiedPreview && (
            <div
              className={`ai-verify-box ${
                aiVerifiedPreview.approved ? "ok" : "flagged"
              }`}
            >
              <div className="ai-verify-head">
                {aiVerifiedPreview.approved ? (
                  <CheckCircle2 size={12} />
                ) : (
                  <AlertTriangle size={12} />
                )}
                <strong>{aiVerifiedPreview.moderationStatus}</strong>
                <span>{Math.round(aiVerifiedPreview.confidence * 100)}%</span>
              </div>
              <p>{aiVerifiedPreview.summary}</p>
            </div>
          )}
        </div>
      </div>

      {/* Sent Reports Tracker synced with Municipality */}
      <div className="incident-list">
        {citizenReports.map((rep) => (
          <div key={rep.id} className="incident-card">
            <div className="incident-top">
              <button
                type="button"
                className="incident-asset-link"
                onClick={() => {
                  const [rx, rz] = rep.coordinates;
                  const match = problems.find(
                    (p) => Math.hypot(p.position[0] - rx, p.position[2] - rz) < 32
                  );
                  setFocusedProblemId(match?.id ?? null);
                  setDemoCameraTarget({
                    position: [rx + 26, 20, rz + 26],
                    target: [rx, 1, rz],
                  });
                }}
              >
                {rep.id}
              </button>
              <span className="status-pill status-operational">{rep.status}</span>
            </div>
            <div className="incident-title">{rep.title}</div>
            {rep.voiceNote && (
              <div className="voice-transcript-chip">
                <Mic size={10} />
                <span>
                  Vocal ({rep.voiceNote.durationSec}s · {rep.voiceNote.moderationStatus}) : «{" "}
                  {rep.voiceNote.transcript} »
                </span>
              </div>
            )}
            {rep.aiVerificationNote && (
              <div className="micro-note">{rep.aiVerificationNote}</div>
            )}
            <div className="incident-meta">
              <span>
                {rep.zone} · GPS [{rep.coordinates.join(", ")}] · {rep.createdAt}
              </span>
            </div>
            {rep.status !== "Confirmed by neighbors" && (
              <button
                type="button"
                className="btn-charcoal-sm"
                onClick={() => advanceCitizenReport(rep.id)}
              >
                <span>
                  {rep.status === "Repaired" ? (
                    <CheckCircle2 size={11} style={{ marginRight: 4, verticalAlign: -1 }} />
                  ) : (
                    <ArrowRight size={11} style={{ marginRight: 4, verticalAlign: -1 }} />
                  )}
                  Avancer statut
                </span>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
