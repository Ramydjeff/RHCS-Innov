import { create } from "zustand";
import { localToLatLng, verifyBabEzzouarGps } from "../geospatial/GeoReference";
import type {
  CitizenReport,
  CitizenReportStatus,
  MunicipalServiceName,
  ProblemType,
} from "./types";
import { useUrbanStore } from "../store/useUrbanStore";

export type MobileCategory =
  | "الطرق"
  | "النفايات"
  | "الإنارة"
  | "المدرسة"
  | "إمكانية الوصول";

export type MobilePriorityLabel = "عاجل" | "متوسط" | "منخفض";
export type MobileReportStatus = "قيد الانتظار" | "تم الحل" | "مرفوض";
export type MobileMode = "c" | "m";
export type MobileCitizenTab = "near" | "new" | "mine" | "alerts" | "profile";
export type MobileWizardStep = 1 | 2 | 3 | 4;

export interface MobileGpsState {
  lat: number;
  lon: number;
  t: string;
  source?: "browser" | "map";
  localCoords?: [number, number];
  inBabEzzouar?: boolean;
}

export interface MobileAiDecision {
  cat: MobileCategory;
  conf: number;
  dec?: "مقبول" | "مرفوض";
  why?: string;
}

export interface MobileReport {
  id: number;
  cat: MobileCategory;
  desc: string;
  loc: string;
  lat?: number;
  lon?: number;
  score: number;
  status: MobileReportStatus;
  n: number;
  author: string;
  voters: string[];
  photo: string | null;
  ai: MobileAiDecision;
  checked: boolean;
  manual?: boolean;
  fixed?: boolean;
  dev?: boolean;
  twinReportId?: string;
}

export interface MobileAlert {
  id: string;
  to: string[];
  t: string;
  d: string;
  bad?: boolean;
  read?: boolean;
}

export interface MobileDraft {
  photo?: string | null;
  size?: number;
  cat?: MobileCategory;
  desc?: string;
  other?: boolean;
}

export interface MobileDevReport {
  id: number;
  cat: MobileCategory;
  ai: MobileAiDecision;
}

export interface BabEzzouarQuickSpot {
  id: string;
  label: string;
  zone: string;
  lat: number;
  lng: number;
}

export const BAB_EZZOUAR_QUICK_SPOTS: BabEzzouarQuickSpot[] = [
  {
    id: "usthb",
    label: "جامعة باب الزوار USTHB",
    zone: "الحرم الجامعي USTHB (باب الزوار)",
    lat: 36.713204,
    lng: 3.179281,
  },
  {
    id: "usthb-auditorium",
    label: "مدرج وبحيرة USTHB",
    zone: "المدرج الكبير وبحيرة USTHB",
    lat: 36.71436,
    lng: 3.17862,
  },
  {
    id: "cite-8-mai",
    label: "حي 8 ماي 1945",
    zone: "حي 8 ماي 1945 · وسط القطاع",
    lat: 36.72,
    lng: 3.1882,
  },
  {
    id: "cfpa",
    label: "مركز التكوين CFPA",
    zone: "مركز التكوين المهني بن مهدي لوناس",
    lat: 36.718463,
    lng: 3.190236,
  },
];

export const MOBILE_CATEGORIES: Record<MobileCategory, number> = {
  الطرق: 45,
  النفايات: 30,
  الإنارة: 35,
  المدرسة: 60,
  "إمكانية الوصول": 50,
};

export const MOBILE_CATEGORY_KEYS = Object.keys(
  MOBILE_CATEGORIES
) as MobileCategory[];

export const MOBILE_STATUS_CLASS: Record<MobileReportStatus, string> = {
  "قيد الانتظار": "s-e",
  "تم الحل": "s-ok",
  مرفوض: "s-b",
};

export function getMobilePriority(score: number): {
  label: MobilePriorityLabel;
  className: "p-u" | "p-m" | "p-f";
} {
  if (score >= 70) return { label: "عاجل", className: "p-u" };
  if (score >= 45) return { label: "متوسط", className: "p-m" };
  return { label: "منخفض", className: "p-f" };
}

export function isPendingVerification(r: MobileReport): boolean {
  return (
    (r.status === "قيد الانتظار" && !r.checked && r.ai.conf < 70) ||
    (r.status === "مرفوض" && r.ai.dec === "مرفوض" && !r.manual)
  );
}

export function mapMobileCategoryToProblemType(cat: MobileCategory): ProblemType {
  switch (cat) {
    case "الطرق":
      return "pothole";
    case "النفايات":
      return "overflowing_bin";
    case "الإنارة":
      return "broken_streetlight";
    case "المدرسة":
      return "missing_school_crosswalk";
    case "إمكانية الوصول":
      return "broken_sidewalk";
  }
}

export function mapProblemTypeToMobileCategory(type: ProblemType): MobileCategory {
  switch (type) {
    case "overflowing_bin":
    case "badly_placed_bin":
    case "litter":
    case "missing_green_buffer":
      return "النفايات";
    case "broken_streetlight":
      return "الإنارة";
    case "missing_school_crosswalk":
      return "المدرسة";
    case "broken_sidewalk":
      return "إمكانية الوصول";
    case "pothole":
    case "chaotic_speedbumps":
    default:
      return "الطرق";
  }
}

export function mapTwinStatusToMobile(
  status: CitizenReportStatus
): MobileReportStatus {
  if (status === "Résolu" || status === "Repaired") return "تم الحل";
  if (status === "Rejeté") return "مرفوض";
  return "قيد الانتظار";
}

export function mapMobileCategoryToService(
  cat: MobileCategory
): MunicipalServiceName {
  switch (cat) {
    case "النفايات":
      return "Régie Propreté Netcom";
    case "الإنارة":
      return "ERMA Éclairage";
    case "الطرق":
    case "المدرسة":
    case "إمكانية الوصول":
    default:
      return "Service Voirie APC";
  }
}

export function canMobileVote(r: MobileReport, me: string): boolean {
  return (
    r.status === "قيد الانتظار" &&
    Boolean(me) &&
    r.author !== me &&
    !r.voters.includes(me)
  );
}

export function findDuplicateMobileReports(
  reports: MobileReport[],
  cat: MobileCategory | undefined,
  gps: MobileGpsState | null,
  excludeOther?: boolean
): MobileReport[] {
  if (excludeOther || !cat || !gps) return [];
  return reports.filter((x) => {
    if (x.lat == null || x.lon == null) return false;
    if (x.status !== "قيد الانتظار" || x.cat !== cat) return false;
    const distKm = Math.hypot(
      (x.lat - gps.lat) * 111,
      (x.lon - gps.lon) * 111 * Math.cos((gps.lat * Math.PI) / 180)
    );
    return distKm < 0.05;
  });
}

export function getMobileUserLevel(points: number): {
  title: "" | "مواطن نشط" | "سفير الحي";
  min: number;
  max: number;
  progressPct: number;
} {
  if (points >= 150) {
    return { title: "سفير الحي", min: 150, max: 150, progressPct: 100 };
  }
  if (points >= 50) {
    return {
      title: "مواطن نشط",
      min: 50,
      max: 150,
      progressPct: Math.round(((points - 50) / 100) * 100),
    };
  }
  return {
    title: "",
    min: 0,
    max: 50,
    progressPct: Math.round((points / 50) * 100),
  };
}

export interface MobileBadge {
  label: string;
  earned: boolean;
}

export function getMobileUserBadges(
  reports: MobileReport[],
  me: string,
  points: number
): MobileBadge[] {
  const mine = reports.filter((r) => r.author === me).length;
  const votes = reports.filter((r) => r.voters.includes(me)).length;
  const solved = reports.filter(
    (r) => r.author === me && r.status === "تم الحل"
  ).length;
  return [
    { label: "أول بلاغ", earned: mine >= 1 },
    { label: "عين الحي (3 تأكيدات)", earned: votes >= 3 },
    { label: "مشكلة محلولة", earned: solved >= 1 },
    { label: "مواطن نشط (50 نقطة)", earned: points >= 50 },
  ];
}

const ARABIC_SEED_TRANSLATIONS: Record<
  string,
  { desc: string; loc: string }
> = {
  "MT-2026-0148": {
    desc: "ممر الراجلين ممسوح أمام المدرسة الابتدائية",
    loc: "باب الزوار · المدرسة الابتدائية 8 ماي",
  },
  "MT-2026-0149": {
    desc: "تراكم النفايات وأكياس ممزقة أمام مركز التكوين المهني",
    loc: "باب الزوار · مركز التكوين CFPA",
  },
  "MT-2026-0150": {
    desc: "عمود إنارة معطل في الشارع الأوسط للحي الجنوبي",
    loc: "باب الزوار · الحي الجنوبي 8 ماي",
  },
};

const INITIAL_USERS: Record<string, number> = {
  سارة: 64,
  كريم: 41,
  نادية: 28,
};

const INITIAL_REPORTS: MobileReport[] = [
  {
    id: 1,
    cat: "المدرسة",
    desc: "ممر الراجلين ممسوح أمام المدرسة الابتدائية",
    loc: "باب الزوار",
    lat: 36.719504,
    lon: 3.188603,
    score: 74,
    status: "قيد الانتظار",
    n: 21,
    author: "سارة",
    voters: [],
    photo: null,
    ai: { cat: "المدرسة", conf: 91 },
    checked: false,
    twinReportId: "MT-2026-0148",
  },
  {
    id: 2,
    cat: "الطرق",
    desc: "حفرة عميقة في الطريق الرئيسي",
    loc: "الحراش",
    score: 68,
    status: "قيد الانتظار",
    n: 14,
    author: "كريم",
    voters: [],
    photo: null,
    ai: { cat: "النفايات", conf: 54 },
    checked: false,
  },
  {
    id: 3,
    cat: "النفايات",
    desc: "حاوية ممتلئة منذ 3 أيام",
    loc: "حسين داي",
    score: 41,
    status: "تم الحل",
    n: 5,
    author: "نادية",
    voters: [],
    photo: null,
    ai: { cat: "النفايات", conf: 88 },
    checked: true,
  },
  {
    id: 4,
    cat: "الإنارة",
    desc: "عمود إنارة معطل، شارع البرتقال",
    loc: "القبة",
    score: 35,
    status: "مرفوض",
    n: 2,
    author: "سارة",
    voters: [],
    photo: null,
    ai: {
      cat: "الإنارة",
      conf: 62,
      dec: "مرفوض",
      why: "الصورة غير صالحة للتحليل",
    },
    checked: false,
  },
];

let toastTimeoutId: ReturnType<typeof setTimeout> | null = null;
let isSyncingToTwin = false;
let isSyncingFromTwin = false;
let subscriptionInitialized = false;

export interface MobilePrototypeStoreState {
  users: Record<string, number>;
  reports: MobileReport[];
  alerts: MobileAlert[];
  devReports: MobileDevReport[];
  me: string;
  tab: MobileCitizenTab;
  step: MobileWizardStep;
  draft: MobileDraft;
  seen: Record<string, true>;
  mode: MobileMode;
  onb: boolean;
  gps: MobileGpsState | null;
  gpsErr: boolean;
  nid: number;
  openedIds: number[];
  lastSubmittedReportId: number | null;
  toastMsg: string | null;
  theme: "light" | "dark";

  showToast: (msg: string) => void;
  setMode: (mode: MobileMode) => void;
  setTheme: (theme: "light" | "dark") => void;
  login: (name: string) => void;
  logout: () => void;
  finishOnboarding: () => void;
  setTab: (tab: MobileCitizenTab) => void;
  setStep: (step: MobileWizardStep) => void;
  updateDraft: (patch: Partial<MobileDraft>) => void;
  setGpsFromBrowser: (lat: number, lon: number) => void;
  setGpsFromMapPick: (
    lat: number,
    lng: number,
    x: number,
    z: number,
    zoneLabel?: string
  ) => void;
  setGpsError: () => void;
  vote: (id: number) => void;
  submitReport: (descInput?: string) => void;
  markAlertsReadForMe: () => void;
  toggleOpened: (id: number) => void;
  acceptReport: (id: number) => void;
  flagDevError: (id: number) => void;
  fixReport: (id: number, cat: MobileCategory, prio: MobilePriorityLabel) => void;
  setReportStatus: (id: number, status: "تم الحل" | "مرفوض") => void;
  syncFromPlatformReports: (twinReports: CitizenReport[]) => void;
  openReportInAiLab: (id: number) => void;
  openReportInAdmin: (id: number) => void;
  resetPrototype: () => void;
}

function runWithTwinSyncGuard(fn: () => void): void {
  isSyncingToTwin = true;
  try {
    fn();
  } finally {
    isSyncingToTwin = false;
  }
}

function ensureLinkedInTwin(report: MobileReport): string | undefined {
  if (report.twinReportId) {
    const existing = useUrbanStore
      .getState()
      .citizenReports.find((r) => r.id === report.twinReportId);
    if (existing) return existing.id;
  }

  const check =
    report.lat != null && report.lon != null
      ? verifyBabEzzouarGps(report.lat, report.lon)
      : verifyBabEzzouarGps(36.72, 3.1882);

  runWithTwinSyncGuard(() => {
    useUrbanStore.getState().addCitizenReport({
      title: `${report.cat} · ${report.desc}`,
      detectedType: mapMobileCategoryToProblemType(report.cat),
      zone: report.loc,
      coordinates: check.localCoords,
      lat: check.lat,
      lng: check.lng,
      anonymized: true,
      hasPhoto: Boolean(report.photo),
      photoPreviewUrl: report.photo ?? undefined,
      gpsAccuracyM: 5,
      aiConfidence: report.ai.conf / 100,
      aiVerificationNote: `تطبيق الهاتف · ${report.ai.cat} (${report.ai.conf}%)`,
    });
  });

  const createdId = useUrbanStore.getState().citizenReports[0]?.id;
  if (createdId) {
    useMobilePrototypeStore.setState((state) => ({
      reports: state.reports.map((r) =>
        r.id === report.id ? { ...r, twinReportId: createdId } : r
      ),
    }));
  }
  return createdId;
}

function syncEnsureValidatedInTwin(report: MobileReport): void {
  const twinId = report.twinReportId;
  if (!twinId) return;
  const urban = useUrbanStore.getState();
  const twin = urban.citizenReports.find((r) => r.id === twinId);
  if (!twin || twin.humanValidated) return;
  runWithTwinSyncGuard(() => {
    urban.validateCitizenReport(
      twinId,
      mapMobileCategoryToService(report.cat),
      mapMobileCategoryToProblemType(report.cat)
    );
  });
}

export const useMobilePrototypeStore = create<MobilePrototypeStoreState>(
  (set, get) => ({
    users: { ...INITIAL_USERS },
    reports: INITIAL_REPORTS.map((r) => ({
      ...r,
      voters: [...r.voters],
      ai: { ...r.ai },
    })),
    alerts: [],
    devReports: [],
    me: "",
    tab: "near",
    step: 1,
    draft: {},
    seen: {},
    mode: "c",
    onb: false,
    gps: null,
    gpsErr: false,
    nid: 10,
    openedIds: [],
    lastSubmittedReportId: null,
    toastMsg: null,
    theme: "light",

    showToast: (msg) => {
      if (toastTimeoutId) clearTimeout(toastTimeoutId);
      set({ toastMsg: msg });
      toastTimeoutId = setTimeout(() => {
        set({ toastMsg: null });
      }, 2800);
    },

    setMode: (mode) => set({ mode }),
    setTheme: (theme) => set({ theme }),

    login: (rawName) =>
      set((state) => {
        const me = rawName.trim() || "مواطن";
        const users = { ...state.users };
        if (users[me] === undefined) users[me] = 0;
        const onb = !state.seen[me];
        const seen: Record<string, true> = { ...state.seen, [me]: true };
        return {
          users,
          me,
          tab: "near",
          step: 1,
          draft: {},
          onb,
          seen,
        };
      }),

    logout: () => set({ me: "" }),
    finishOnboarding: () => set({ onb: false }),

    setTab: (tab) =>
      set((state) => ({
        tab,
        ...(tab === "new" ? { step: 1 as MobileWizardStep, draft: {} } : {}),
        alerts:
          tab === "alerts" && state.me
            ? state.alerts.map((a) =>
                a.to.includes(state.me) ? { ...a, read: true } : a
              )
            : state.alerts,
      })),

    setStep: (step) => set({ step }),
    updateDraft: (patch) =>
      set((state) => ({ draft: { ...state.draft, ...patch } })),

    setGpsFromBrowser: (lat, lon) => {
      const check = verifyBabEzzouarGps(lat, lon);
      set({
        gps: {
          lat,
          lon,
          t: `${lat.toFixed(4)}, ${lon.toFixed(4)}${check.inCommune ? " · باب الزوار" : ""}`,
          source: "browser",
          localCoords: check.localCoords,
          inBabEzzouar: check.valid,
        },
        gpsErr: false,
      });
    },

    setGpsFromMapPick: (lat, lng, x, z, zoneLabel) => {
      set({
        gps: {
          lat,
          lon: lng,
          t: zoneLabel
            ? `${zoneLabel} · ${lat.toFixed(4)}, ${lng.toFixed(4)}`
            : `${lat.toFixed(4)}, ${lng.toFixed(4)} · باب الزوار`,
          source: "map",
          localCoords: [x, z],
          inBabEzzouar: true,
        },
        gpsErr: false,
      });
    },

    setGpsError: () => set({ gps: null, gpsErr: true }),

    vote: (id) => {
      const state = get();
      const target = state.reports.find((r) => r.id === id);
      if (!target || !canMobileVote(target, state.me)) return;

      const updatedUsers = {
        ...state.users,
        [state.me]: (state.users[state.me] || 0) + 2,
      };
      const updatedReports = state.reports.map((r) =>
        r.id === id
          ? {
              ...r,
              voters: [...r.voters, state.me],
              n: r.n + 1,
              score: Math.min(100, r.score + 4),
            }
          : r
      );

      set({
        users: updatedUsers,
        reports: updatedReports,
        ...(state.tab === "new"
          ? {
              draft: {},
              step: 1 as MobileWizardStep,
              tab: "mine" as MobileCitizenTab,
            }
          : {}),
      });

      if (target.twinReportId) {
        runWithTwinSyncGuard(() => {
          useUrbanStore.getState().confirmCitizenReport(target.twinReportId!);
        });
      }
      get().showToast("شكراً! +2 نقطة، ارتفعت الأولوية");
    },

    submitReport: (descInput) => {
      const state = get();
      const { draft, gps, me } = state;
      if (!draft.cat || !gps || !me) return;

      const sz = draft.size || 7;
      const bad = sz % 3 === 0;
      const ref = sz % 5 === 0;
      const catIndex = MOBILE_CATEGORY_KEYS.indexOf(draft.cat);
      const inferredAiCat = bad
        ? MOBILE_CATEGORY_KEYS[(catIndex + 1) % MOBILE_CATEGORY_KEYS.length]
        : draft.cat;
      const aiConf = bad ? 55 + (sz % 10) : 80 + (sz % 15);
      const desc =
        (descInput ?? draft.desc ?? "").trim() || "مشكلة مبلغ عنها في الميدان";
      const score = Math.min(
        100,
        MOBILE_CATEGORIES[draft.cat] + Math.floor(Math.random() * 15)
      );

      // Guarantee every demand submitted in the mobile prototype reaches the AI & Platform store
      const rawCheck = verifyBabEzzouarGps(gps.lat, gps.lon);
      const syncedCheck = rawCheck.inCommune
        ? rawCheck
        : verifyBabEzzouarGps(36.7195, 3.1891);
      const syncedZone = rawCheck.inCommune
        ? gps.t
        : `حي 8 ماي 1945 · مزامنة الهاتف (${gps.t})`;

      let twinReportId: string | undefined;
      runWithTwinSyncGuard(() => {
        const urbanBefore = useUrbanStore.getState();
        urbanBefore.addCitizenReport({
          title: `${draft.cat} · ${desc}`,
          detectedType: mapMobileCategoryToProblemType(draft.cat!),
          zone: syncedZone,
          coordinates: syncedCheck.localCoords,
          lat: syncedCheck.lat,
          lng: syncedCheck.lng,
          anonymized: true,
          hasPhoto: Boolean(draft.photo),
          photoPreviewUrl: draft.photo ?? undefined,
          gpsAccuracyM: 5,
          aiConfidence: aiConf / 100,
          aiVerificationNote: ref
            ? `استلام الذكاء (تطبيق الهاتف) : الصورة غير واضحة (${aiConf}%) — بانتظار المراجعة`
            : `استلام الذكاء (تطبيق الهاتف) : ${inferredAiCat} (${aiConf}%)`,
        });
        twinReportId = useUrbanStore.getState().citizenReports[0]?.id;
        if (ref && twinReportId) {
          useUrbanStore
            .getState()
            .rejectCitizenReport(twinReportId, "الصورة غير صالحة للتحليل");
        }
      });

      const nextReportId = state.nid;
      const nextReport: MobileReport = {
        id: nextReportId,
        cat: draft.cat,
        desc,
        loc: gps.t,
        lat: syncedCheck.lat,
        lon: syncedCheck.lng,
        score,
        status: ref ? "مرفوض" : "قيد الانتظار",
        n: 1,
        author: me,
        voters: [],
        photo: draft.photo ?? null,
        ai: {
          cat: inferredAiCat,
          conf: aiConf,
          dec: ref ? "مرفوض" : "مقبول",
          why: ref ? "الصورة غير صالحة للتحليل" : "",
        },
        checked: false,
        twinReportId,
      };

      set({
        nid: state.nid + 1,
        reports: [...state.reports, nextReport],
        lastSubmittedReportId: nextReportId,
        users: {
          ...state.users,
          [me]: (state.users[me] || 0) + 10,
        },
        step: 4,
      });
    },

    markAlertsReadForMe: () =>
      set((state) => ({
        alerts: state.me
          ? state.alerts.map((a) =>
              a.to.includes(state.me) ? { ...a, read: true } : a
            )
          : state.alerts,
      })),

    toggleOpened: (id) =>
      set((state) => ({
        openedIds: state.openedIds.includes(id)
          ? state.openedIds.filter((x) => x !== id)
          : [...state.openedIds, id],
      })),

    acceptReport: (id) => {
      const target = get().reports.find((r) => r.id === id);
      if (!target) return;
      const updated = {
        ...target,
        status: "قيد الانتظار" as const,
        manual: true,
        checked: true,
      };
      set((state) => ({
        reports: state.reports.map((r) => (r.id === id ? updated : r)),
      }));
      syncEnsureValidatedInTwin(updated);
      get().showToast("تم قبول البلاغ يدوياً");
    },

    flagDevError: (id) => {
      const target = get().reports.find((r) => r.id === id);
      if (!target) return;
      set((state) => ({
        reports: state.reports.map((r) =>
          r.id === id ? { ...r, dev: true } : r
        ),
        devReports: [
          ...state.devReports,
          { id, cat: target.cat, ai: { ...target.ai } },
        ],
      }));
      get().showToast("تم إرسال الخطأ إلى فريق تطوير الذكاء الاصطناعي");
    },

    fixReport: (id, cat, prio) => {
      const target = get().reports.find((r) => r.id === id);
      if (!target) return;
      const currentPrio = getMobilePriority(target.score).label;
      const changed = cat !== target.cat || currentPrio !== prio;
      const nextScore =
        currentPrio !== prio
          ? { عاجل: 80, متوسط: 55, منخفض: 25 }[prio]
          : target.score;

      const updated: MobileReport = {
        ...target,
        cat,
        score: nextScore,
        checked: true,
        fixed: target.fixed || changed,
      };

      set((state) => ({
        reports: state.reports.map((r) => (r.id === id ? updated : r)),
        openedIds: state.openedIds.filter((x) => x !== id),
      }));
      syncEnsureValidatedInTwin(updated);
      get().showToast(
        changed ? "تم حفظ التصحيح" : "تم اعتماد تحليل الذكاء الاصطناعي"
      );
    },

    setReportStatus: (id, status) => {
      const state = get();
      const target = state.reports.find((r) => r.id === id);
      if (!target) return;

      const to = [target.author, ...target.voters];
      const users = { ...state.users };
      let alert: MobileAlert;

      if (status === "تم الحل") {
        users[target.author] = (users[target.author] || 0) + 20;
        target.voters.forEach((v) => {
          users[v] = (users[v] || 0) + 5;
        });
        alert = {
          id: `ALR-${id}-${Date.now()}`,
          to,
          t: "تم حل المشكلة",
          d: `${target.cat} — ${target.desc}`,
        };

        if (target.twinReportId) {
          syncEnsureValidatedInTwin(target);
          runWithTwinSyncGuard(() => {
            useUrbanStore
              .getState()
              .resolveCitizenReport(
                target.twinReportId!,
                `تم الحل عبر تطبيق الموظف (${target.cat} — ${target.desc})`
              );
          });
        }
      } else {
        alert = {
          id: `ALR-${id}-${Date.now()}`,
          to,
          t: "بلاغ مرفوض",
          d: `${target.cat} — ${target.desc}`,
          bad: true,
        };
        if (target.twinReportId) {
          runWithTwinSyncGuard(() => {
            useUrbanStore
              .getState()
              .rejectCitizenReport(
                target.twinReportId!,
                "مرفوض من فضاء موظف البلدية (تطبيق الهاتف)"
              );
          });
        }
      }

      set({
        reports: state.reports.map((r) =>
          r.id === id ? { ...r, status } : r
        ),
        users,
        alerts: [...state.alerts, alert],
        openedIds: state.openedIds.filter((x) => x !== id),
      });
      get().showToast("تم إرسال الإشعار إلى المواطنين المعنيين");
    },

    syncFromPlatformReports: (twinReports) => {
      if (isSyncingToTwin || isSyncingFromTwin) return;
      isSyncingFromTwin = true;
      try {
        set((state) => {
          let changed = false;
          let nextNid = state.nid;
          const users = { ...state.users };
          const alerts = [...state.alerts];
          const updatedReports = state.reports.map((mob) => {
            if (!mob.twinReportId) return mob;
            const twin = twinReports.find((t) => t.id === mob.twinReportId);
            if (!twin) return mob;

            const mappedStatus = mapTwinStatusToMobile(twin.status);
            const nextN = Math.max(mob.n, twin.followersCount ?? 1);
            const nextChecked = mob.checked || Boolean(twin.humanValidated);

            if (
              mappedStatus !== mob.status ||
              nextN !== mob.n ||
              nextChecked !== mob.checked
            ) {
              changed = true;
              if (mappedStatus === "تم الحل" && mob.status !== "تم الحل") {
                users[mob.author] = (users[mob.author] || 0) + 20;
                mob.voters.forEach((v) => {
                  users[v] = (users[v] || 0) + 5;
                });
                alerts.push({
                  id: `ALR-SYNC-${mob.id}-${Date.now()}`,
                  to: [mob.author, ...mob.voters],
                  t: "تم حل المشكلة",
                  d: `${mob.cat} — ${mob.desc}`,
                });
              } else if (mappedStatus === "مرفوض" && mob.status !== "مرفوض") {
                alerts.push({
                  id: `ALR-REJ-${mob.id}-${Date.now()}`,
                  to: [mob.author, ...mob.voters],
                  t: "بلاغ مرفوض",
                  d: `${mob.cat} — ${mob.desc}`,
                  bad: true,
                });
              }
              return {
                ...mob,
                status: mappedStatus,
                n: nextN,
                checked: nextChecked,
              };
            }
            return mob;
          });

          const linkedIds = new Set(
            updatedReports.map((r) => r.twinReportId).filter(Boolean)
          );

          const imported: MobileReport[] = [];
          for (const twin of twinReports) {
            if (linkedIds.has(twin.id)) continue;
            changed = true;
            const cat = mapProblemTypeToMobileCategory(twin.detectedType);
            const geo =
              twin.lat != null && twin.lng != null
                ? { lat: twin.lat, lng: twin.lng }
                : localToLatLng(twin.coordinates[0], twin.coordinates[1]);
            const arPreset = ARABIC_SEED_TRANSLATIONS[twin.id];
            const n = twin.followersCount ?? 1;
            const status = mapTwinStatusToMobile(twin.status);
            imported.push({
              id: nextNid++,
              cat,
              desc: arPreset?.desc ?? twin.title,
              loc: arPreset?.loc ?? twin.zone,
              lat: geo.lat,
              lon: geo.lng,
              score: Math.min(100, MOBILE_CATEGORIES[cat] + (n - 1) * 2),
              status,
              n,
              author: "منصة التوأم",
              voters: [],
              photo: twin.photoPreviewUrl ?? null,
              ai: {
                cat,
                conf: Math.round((twin.aiConfidence ?? 0.88) * 100),
                dec: status === "مرفوض" ? "مرفوض" : "مقبول",
              },
              checked: Boolean(twin.humanValidated),
              twinReportId: twin.id,
            });
          }

          if (!changed) return state;
          return {
            reports: [...updatedReports, ...imported],
            nid: nextNid,
            users,
            alerts,
          };
        });
      } finally {
        isSyncingFromTwin = false;
      }
    },

    openReportInAiLab: (id) => {
      const target = get().reports.find((r) => r.id === id);
      if (!target) return;
      const twinId = ensureLinkedInTwin(target);
      if (!twinId) return;
      const urban = useUrbanStore.getState();
      urban.setAiFocusedReportId(twinId);
      urban.setAiPageOpen(true);
    },

    openReportInAdmin: (id) => {
      const target = get().reports.find((r) => r.id === id);
      if (!target) return;
      ensureLinkedInTwin(target);
      focusMobileReportIn3D(target);
      const urban = useUrbanStore.getState();
      urban.setActiveTab("citizen");
      urban.setCitizenSubTab("admin");
    },

    resetPrototype: () =>
      set({
        users: { ...INITIAL_USERS },
        reports: INITIAL_REPORTS.map((r) => ({
          ...r,
          voters: [...r.voters],
          ai: { ...r.ai },
        })),
        alerts: [],
        devReports: [],
        me: "",
        tab: "near",
        step: 1,
        draft: {},
        seen: {},
        mode: "c",
        onb: false,
        gps: null,
        gpsErr: false,
        nid: 10,
        openedIds: [],
        lastSubmittedReportId: null,
        toastMsg: null,
      }),
  })
);

export function initPlatformMobileSync(): void {
  if (subscriptionInitialized) return;
  subscriptionInitialized = true;

  // Initial pull of existing Bab Ezzouar platform citizenReports
  useMobilePrototypeStore
    .getState()
    .syncFromPlatformReports(useUrbanStore.getState().citizenReports);

  // Live subscription: any change in platform citizenReports updates mobile app immediately
  useUrbanStore.subscribe((state, prevState) => {
    if (state.citizenReports !== prevState.citizenReports) {
      useMobilePrototypeStore
        .getState()
        .syncFromPlatformReports(state.citizenReports);
    }
  });
}

export function focusMobileReportIn3D(report: MobileReport): void {
  const urban = useUrbanStore.getState();
  if (report.twinReportId) {
    const linkedProblem = urban.problems.find(
      (p) => p.photoId === report.twinReportId
    );
    if (linkedProblem) {
      urban.selectProblem(linkedProblem.id, true);
      return;
    }
  }
  if (report.lat == null || report.lon == null) {
    const fallback = localToLatLng(36, 55);
    urban.goToGpsDirect(
      fallback.lat,
      fallback.lng,
      `${report.cat} · ${report.loc}`
    );
    return;
  }
  urban.goToGpsDirect(
    report.lat,
    report.lon,
    `${report.cat} · ${report.desc}`
  );
}
