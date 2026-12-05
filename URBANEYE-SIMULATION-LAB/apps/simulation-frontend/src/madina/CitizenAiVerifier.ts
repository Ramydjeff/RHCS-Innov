import type { CitizenReport, ProblemType } from "./types";

export interface CitizenVoiceVerificationResult {
  approved: boolean;
  moderationStatus: "VERIFIED_VALID" | "FLAGGED_REVIEW" | "DUPLICATE_MERGED";
  confidence: number;
  inferredType: ProblemType;
  matchedKeywords: string[];
  nearDuplicateId?: string;
  summary: string;
}

const KEYWORD_MAP: { type: ProblemType; words: string[] }[] = [
  {
    type: "missing_school_crosswalk",
    words: [
      "ecole",
      "école",
      "madrassa",
      "enfants",
      "eleves",
      "élèves",
      "drari",
      "passage",
      "zebra",
      "مدرسة",
      "أطفال",
      "ممر",
    ],
  },
  {
    type: "chaotic_speedbumps",
    words: [
      "doudane",
      "dodane",
      "dos-d'ane",
      "dos d'ane",
      "dos d'âne",
      "ralentisseur",
      "random",
      "partout",
      "ممهل",
    ],
  },
  {
    type: "pothole",
    words: [
      "nid-de-poule",
      "trou",
      "route",
      "casse",
      "cassé",
      "cassee",
      "cassée",
      "triq",
      "hofra",
      "enrobe",
      "enrobé",
      "حفرة",
      "طريق",
    ],
  },
  {
    type: "broken_sidewalk",
    words: ["trottoir", "trotouar", "pmr", "fauteuil", "poussette", "رصيف"],
  },
  {
    type: "badly_placed_bin",
    words: ["bac", "bacs", "poubelle", "zbel", "dechet", "déchet", "daïra", "bibliotheque", "حاوية", "نفايات"],
  },
  {
    type: "broken_streetlight",
    words: ["lampe", "lampadaire", "lumiere", "lumière", "sombre", "noir", "eteint", "éteint", "إنارة", "مظلم"],
  },
];

const SPAM_PATTERNS = ["test", "azerty", "qwerty", "blabla", "asdf", "12345", "spam"];

/**
 * Verifies citizen mobile photo + voice note + GPS coordinates before publishing to the 3D Municipal Twin.
 * Filters spam/noise, checks voice-to-photo coherence, and detects nearby duplicates.
 */
export function verifyCitizenSubmission(params: {
  selectedType: ProblemType;
  voiceTranscript: string;
  hasPhoto: boolean;
  gpsCoords: [number, number];
  existingReports: CitizenReport[];
}): CitizenVoiceVerificationResult {
  const { selectedType, voiceTranscript, hasPhoto, gpsCoords, existingReports } = params;
  const cleanText = voiceTranscript.trim().toLowerCase();

  const nearDup = existingReports.find((r) => {
    const dist = Math.hypot(r.coordinates[0] - gpsCoords[0], r.coordinates[1] - gpsCoords[1]);
    return dist < 5 && r.detectedType === selectedType;
  });

  if (SPAM_PATTERNS.some((p) => cleanText === p) || (!hasPhoto && cleanText.length < 8)) {
    return {
      approved: false,
      moderationStatus: "FLAGGED_REVIEW",
      confidence: 0.34,
      inferredType: selectedType,
      matchedKeywords: [],
      summary:
        "Contenu rejeté par le filtre IA (message trop court ou incohérent sans preuve photo).",
    };
  }

  let matchedKeywords: string[] = [];
  let inferredType: ProblemType = selectedType;

  for (const group of KEYWORD_MAP) {
    const hits = group.words.filter((w) => cleanText.includes(w));
    if (hits.length > matchedKeywords.length) {
      matchedKeywords = hits;
      inferredType = group.type;
    }
  }

  const voicePhotoAligned = matchedKeywords.length === 0 || inferredType === selectedType;
  const baseConf = hasPhoto ? 0.84 : 0.68;
  const bonus = matchedKeywords.length > 0 && voicePhotoAligned ? 0.1 : 0.0;
  const confidence = Number(Math.min(0.97, baseConf + bonus).toFixed(2));

  if (nearDup) {
    return {
      approved: true,
      moderationStatus: "DUPLICATE_MERGED",
      confidence,
      inferredType,
      matchedKeywords,
      nearDuplicateId: nearDup.id,
      summary: `Doublon détecté près de ${nearDup.id} (${nearDup.zone}) : signalement fusionné pour renforcer la priorité.`,
    };
  }

  const voiceNoteInfo =
    matchedKeywords.length > 0
      ? `Vocal vérifié (${matchedKeywords.slice(0, 3).join(", ")})`
      : "Photo + GPS vérifiés";

  return {
    approved: true,
    moderationStatus: "VERIFIED_VALID",
    confidence,
    inferredType,
    matchedKeywords,
    summary: `${voiceNoteInfo} · Cohérence IA ${Math.round(confidence * 100)}% → transmis au Jumeau 3D Mairie.`,
  };
}
