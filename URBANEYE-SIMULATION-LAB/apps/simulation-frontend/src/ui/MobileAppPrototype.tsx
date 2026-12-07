import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BatteryFull,
  Bell,
  Box,
  Brain,
  Bug,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Moon,
  ShieldCheck,
  Signal,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  User,
  Wifi,
  X,
  XCircle,
} from "lucide-react";
import {
  BAB_EZZOUAR_QUICK_SPOTS,
  canMobileVote,
  findDuplicateMobileReports,
  focusMobileReportIn3D,
  getMobilePriority,
  getMobileUserBadges,
  getMobileUserLevel,
  isPendingVerification,
  MOBILE_CATEGORY_KEYS,
  MOBILE_STATUS_CLASS,
  useMobilePrototypeStore,
  type MobileCategory,
  type MobilePriorityLabel,
  type MobileReport,
} from "../madina/mobilePrototypeStore";
import { verifyBabEzzouarGps } from "../geospatial/GeoReference";
import { useUrbanStore } from "../store/useUrbanStore";
import { MapsDirectWidget } from "./MapsDirectWidget";
import "./MobileAppPrototype.css";

interface MobileAppPrototypeProps {
  embedded?: boolean;
  docked?: boolean;
}

type EmployeeTab = "queue" | "all" | "urgent" | "dev";
type EmployeeKpiFilter = "none" | "pending" | "waiting" | "urgent" | "fixed";
type CitizenMineFilter = "all" | "waiting" | "solved" | "rejected";

const ONBOARDING_CARDS = [
  {
    key: "cam",
    title: "التقط صورة",
    body: "صور المشكلة مع الفئة. يتم إرسال الطلب مباشرة للذكاء الاصطناعي.",
    Icon: Camera,
  },
  {
    key: "ok",
    title: "أكد البلاغ",
    body: "تم الإبلاغ مسبقاً؟ يكفي الضغط على زر «أنا أيضاً».",
    Icon: Check,
  },
  {
    key: "bell",
    title: "تابع في المنصة",
    body: "شاهد طلبك في الخريطة ثلاثية الأبعاد وفي صفحة الذكاء الاصطناعي.",
    Icon: Bell,
  },
] as const;

const SAMPLE_PHOTOS: {
  label: string;
  cat: MobileCategory;
  desc: string;
  url: string;
  simulatedSize: number;
}[] = [
  {
    label: "طريق (حي 8 ماي)",
    cat: "الطرق",
    desc: "حفرة عميقة في الطريق الرئيسي",
    url: "/evidence/real_pothole_terrain.jpg",
    simulatedSize: 7001,
  },
  {
    label: "مدرسة (ثقة منخفضة)",
    cat: "المدرسة",
    desc: "ممر الراجلين ممسوح أمام المدرسة",
    url: "/evidence/real_school_terrain.jpg",
    simulatedSize: 7002,
  },
  {
    label: "نفايات CFPA",
    cat: "النفايات",
    desc: "تراكم النفايات وأكياس ممزقة أمام المركز",
    url: "/evidence/poubelle_cfpa_terrain.jpg",
    simulatedSize: 7004,
  },
];

const QUICK_DESC_SNIPPETS = [
  "حفرة عميقة تشكل خطراً على السيارات",
  "تراكم نفايات وحاوية ممتلئة",
  "إنارة عمومية معطلة ليلاً",
  "ممر راجلين ممسوح أمام المدرسة",
];

function formatClock(): string {
  return new Date().toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function VoteAction({
  report,
  me,
  onVote,
}: {
  report: MobileReport;
  me: string;
  onVote: (id: number) => void;
}) {
  if (canMobileVote(report, me)) {
    return (
      <button
        type="button"
        className="mt-vote"
        onClick={() => onVote(report.id)}
      >
        أنا أيضاً
      </button>
    );
  }
  if (report.author === me || report.voters.includes(me)) {
    return (
      <span className="mt-done">
        <Check size={16} aria-hidden="true" />
        تم التأكيد
      </span>
    );
  }
  return null;
}

function DemandPipelineStrip({ report }: { report: MobileReport }) {
  const isSolved = report.status === "تم الحل";
  const isRejected = report.status === "مرفوض";
  const isVerified = report.checked || report.manual || isSolved;

  return (
    <div className="mt-pipeline" aria-label="تتبع الطلب في المنصة">
      <div className={`mt-pipe-step ${isRejected ? "rejected" : "done"}`}>
        <i />
        <span>1. استلام AI ({report.ai.conf}%)</span>
      </div>
      <div
        className={`mt-pipe-step ${
          isRejected ? "rejected" : isVerified ? "done" : "active"
        }`}
      >
        <i />
        <span>
          {isRejected
            ? "2. مرفوض"
            : isVerified
              ? "2. موثق"
              : "2. قيد الانتظار"}
        </span>
      </div>
      <div
        className={`mt-pipe-step ${
          isSolved ? "done" : isVerified ? "active" : ""
        }`}
      >
        <i />
        <span>{isSolved ? "3. تم الحل 3D" : "3. التوأم 3D"}</span>
      </div>
    </div>
  );
}

function CitizenReportCard({
  report,
  extra,
  showPipeline,
  onJumpTo3D,
  onOpenAiLab,
}: {
  report: MobileReport;
  extra: React.ReactNode;
  showPipeline?: boolean;
  onJumpTo3D: (report: MobileReport) => void;
  onOpenAiLab: (id: number) => void;
}) {
  const prio = getMobilePriority(report.score);
  const canLocate = report.lat != null || Boolean(report.twinReportId);

  return (
    <article className="mt-card">
      <div className="mt-row">
        <div className="mt-thumb">
          {report.photo ? (
            <img src={report.photo} alt={report.cat} />
          ) : (
            report.cat[0]
          )}
        </div>
        <div className="mt-grow">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
            }}
          >
            <h3>{report.cat}</h3>
            {report.twinReportId && (
              <span className="mt-twin-chip">{report.twinReportId}</span>
            )}
          </div>
          <p className="mt-meta">{report.desc}</p>
          <p className="mt-meta">{report.loc}</p>
          <div className="mt-pl">
            <span className={`mt-pill ${prio.className}`}>{prio.label}</span>
            <span className={`mt-pill ${MOBILE_STATUS_CLASS[report.status]}`}>
              {report.status}
            </span>
          </div>
        </div>
      </div>

      {showPipeline && <DemandPipelineStrip report={report} />}

      <div className="mt-act">
        {extra}
        <span className="mt-meta">{report.n} تأكيد</span>
        <div
          style={{
            marginInlineStart: "auto",
            display: "inline-flex",
            gap: 5,
            alignItems: "center",
          }}
        >
          <button
            type="button"
            className="mt-ai-link-btn"
            onClick={() => onOpenAiLab(report.id)}
            title="عرض البلاغ المستلم في صفحة الذكاء الاصطناعي"
          >
            <Brain size={12} aria-hidden="true" />
            صفحة AI
          </button>
          {canLocate && (
            <button
              type="button"
              className="mt-3d-jump"
              onClick={() => onJumpTo3D(report)}
              title="تحديد الموقع في المشهد ثلاثي الأبعاد لباب الزوار"
            >
              <Box size={12} aria-hidden="true" />
              3D
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function EmployeeReportCard({
  report,
  opened,
  onToggleOpen,
  onFix,
  onSetStatus,
  onAccept,
  onFlagDev,
  onJumpTo3D,
  onOpenAiLab,
}: {
  report: MobileReport;
  opened: boolean;
  onToggleOpen: (id: number) => void;
  onFix: (id: number, cat: MobileCategory, prio: MobilePriorityLabel) => void;
  onSetStatus: (id: number, status: "تم الحل" | "مرفوض") => void;
  onAccept: (id: number) => void;
  onFlagDev: (id: number) => void;
  onJumpTo3D: (report: MobileReport) => void;
  onOpenAiLab: (id: number) => void;
}) {
  const prio = getMobilePriority(report.score);
  const [editCat, setEditCat] = useState<MobileCategory>(report.cat);
  const [editPrio, setEditPrio] = useState<MobilePriorityLabel>(prio.label);

  const att = report.status === "قيد الانتظار";
  const low = report.ai.conf < 70 && !report.checked;
  const aiRef =
    report.status === "مرفوض" && report.ai.dec === "مرفوض" && !report.manual;
  const canLocate = report.lat != null || Boolean(report.twinReportId);
  const aiBarColor =
    report.ai.conf >= 75 && report.ai.dec !== "مرفوض"
      ? "var(--mt-ok)"
      : report.ai.dec === "مرفوض"
        ? "var(--mt-bad)"
        : "var(--mt-warn)";

  return (
    <article className={`mt-card ${low || aiRef ? "warnc" : ""}`}>
      <div className="mt-row">
        <div className="mt-thumb">
          {report.photo ? (
            <img src={report.photo} alt={report.cat} />
          ) : (
            report.cat[0]
          )}
        </div>
        <div className="mt-grow">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
            }}
          >
            <h3>{report.cat}</h3>
            <div style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
              {report.twinReportId && (
                <span className="mt-twin-chip">{report.twinReportId}</span>
              )}
              {canLocate && (
                <button
                  type="button"
                  className="mt-3d-jump"
                  onClick={() => onJumpTo3D(report)}
                  title="تحديد الموقع في المشهد ثلاثي الأبعاد"
                >
                  <Box size={12} aria-hidden="true" />
                  3D
                </button>
              )}
            </div>
          </div>
          <p className="mt-meta" style={{ marginTop: 2 }}>
            {report.desc}
          </p>
          <p className="mt-meta">
            {report.loc} · {report.n} تأكيد · {report.author}
          </p>

          <div className="mt-pl">
            <span className={`mt-pill ${prio.className}`}>{prio.label}</span>
            <span className={`mt-pill ${MOBILE_STATUS_CLASS[report.status]}`}>
              {report.status}
            </span>
            <span className="mt-score-badge">{report.score} نقطة</span>
          </div>
        </div>
      </div>

      {/* Rich Mobile AI Diagnostic Box without emoji */}
      <div className={`mt-ai-box ${low || aiRef ? "low" : ""}`}>
        <div className="mt-ai-top">
          <span
            style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
          >
            <Sparkles size={13} aria-hidden="true" />
            الذكاء: {report.ai.dec || "مقبول"} ({report.ai.conf} %)
          </span>
          <span
            className="mt-meta"
            style={{
              fontSize: 11.5,
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            {report.checked ? (
              <>
                <Check size={12} aria-hidden="true" />
                موثق
              </>
            ) : low || aiRef ? (
              <>
                <AlertTriangle size={12} aria-hidden="true" />
                للمراجعة
              </>
            ) : (
              report.ai.cat
            )}
          </span>
        </div>

        <div className="mt-ai-conf-bar" aria-hidden="true">
          <i
            style={{
              width: `${report.ai.conf}%`,
              background: aiBarColor,
            }}
          />
        </div>

        <div className="mt-meta" style={{ fontSize: 12 }}>
          قراءة النموذج: <b>{report.ai.cat}</b>
          {report.ai.cat !== report.cat
            ? ` (تصنيف المواطن: ${report.cat})`
            : ""}
          {report.ai.why ? ` · ${report.ai.why}` : ""}
          {report.manual ? " · مقبول يدوياً" : ""}
        </div>
      </div>

      {/* Primary Action Grid */}
      {att && (
        <div className="mt-emp-actions">
          <button
            type="button"
            className="mt-btn ok"
            onClick={() => onSetStatus(report.id, "تم الحل")}
          >
            <CheckCircle2 size={15} aria-hidden="true" />
            تم الحل
          </button>
          <button
            type="button"
            className="mt-btn subtle"
            onClick={() => onSetStatus(report.id, "مرفوض")}
          >
            <XCircle size={15} aria-hidden="true" />
            رفض
          </button>
        </div>
      )}

      {/* Secondary Inspector Controls */}
      <div className="mt-emp-secondary">
        {att && (
          <button
            type="button"
            className="mt-btn sm ghost"
            onClick={() => {
              setEditCat(report.cat);
              setEditPrio(prio.label);
              onToggleOpen(report.id);
            }}
          >
            <SlidersHorizontal size={13} aria-hidden="true" />
            {opened ? "إغلاق" : "مراجعة الذكاء"}
          </button>
        )}
        {aiRef && (
          <button
            type="button"
            className="mt-btn sm"
            onClick={() => onAccept(report.id)}
          >
            <Check size={13} aria-hidden="true" />
            قبول يدوي
          </button>
        )}
        <button
          type="button"
          className="mt-btn sm subtle"
          onClick={() => onOpenAiLab(report.id)}
          title="معاينة التحليل المرئي في صفحة الذكاء الاصطناعي"
        >
          <Brain size={13} aria-hidden="true" />
          مختبر IA
        </button>
        {(att || aiRef || report.manual) &&
          (report.dev ? (
            <span className="mt-done" style={{ fontSize: 12 }}>
              <Check size={13} aria-hidden="true" />
              تم إرسال الخطأ لفريق التطوير
            </span>
          ) : (
            <button
              type="button"
              className="mt-btn sm subtle"
              onClick={() => onFlagDev(report.id)}
            >
              <Bug size={13} aria-hidden="true" />
              خطأ AI
            </button>
          ))}
      </div>

      {/* Inline AI Correction Sheet */}
      {att && opened && (
        <div className="mt-panel">
          <div>
            <label className="mt-label">الفئة الصحيحة</label>
            <div className="mt-chips">
              {MOBILE_CATEGORY_KEYS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`mt-chip ${editCat === c ? "on" : ""}`}
                  onClick={() => setEditCat(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mt-label">الأولوية الصحيحة</label>
            <div className="mt-seg-prio">
              {(["عاجل", "متوسط", "منخفض"] as MobilePriorityLabel[]).map(
                (p) => (
                  <button
                    key={p}
                    type="button"
                    className={editPrio === p ? "on" : ""}
                    onClick={() => setEditPrio(p)}
                  >
                    {p}
                  </button>
                )
              )}
            </div>
          </div>

          <button
            type="button"
            className="mt-btn"
            style={{ minHeight: 40 }}
            onClick={() => onFix(report.id, editCat, editPrio)}
          >
            <Check size={15} aria-hidden="true" />
            حفظ التحقق
          </button>
          <p className="mt-meta" style={{ fontSize: 12 }}>
            إذا كان الذكاء محقاً، احفظ دون تغيير. تصحيحاتك تساعد على تحسين دقة
            النموذج.
          </p>
        </div>
      )}
    </article>
  );
}

export function MobileAppPrototype({
  embedded = false,
  docked = false,
}: MobileAppPrototypeProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [nameInput, setNameInput] = useState("");
  const [pwInput, setPwInput] = useState("");
  const [nowTime, setNowTime] = useState(formatClock);
  const [empTab, setEmpTab] = useState<EmployeeTab>("queue");
  const [empKpiFilter, setEmpKpiFilter] = useState<EmployeeKpiFilter>("none");
  const [mineFilter, setMineFilter] = useState<CitizenMineFilter>("all");
  const [mapExpanded, setMapExpanded] = useState<boolean>(true);

  useEffect(() => {
    const id = setInterval(() => setNowTime(formatClock()), 30000);
    return () => clearInterval(id);
  }, []);

  const {
    users,
    reports,
    alerts,
    devReports,
    me,
    tab,
    step,
    draft,
    mode,
    onb,
    gps,
    gpsErr,
    openedIds,
    lastSubmittedReportId,
    toastMsg,
    theme,
    showToast,
    setMode,
    setTheme,
    login,
    logout,
    finishOnboarding,
    setTab,
    setStep,
    updateDraft,
    setGpsFromBrowser,
    setGpsFromMapPick,
    setGpsError,
    vote,
    submitReport,
    toggleOpened,
    acceptReport,
    flagDevError,
    fixReport,
    setReportStatus,
    openReportInAiLab,
    openReportInAdmin,
  } = useMobilePrototypeStore();

  const setMobileAppOpen = useUrbanStore((state) => state.setMobileAppOpen);
  const mobileDockLayout = useUrbanStore((state) => state.mobileDockLayout);
  const setMobileDockLayout = useUrbanStore(
    (state) => state.setMobileDockLayout
  );
  const goToGpsDirect = useUrbanStore((state) => state.goToGpsDirect);

  const requestBrowserGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsError();
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setGpsFromBrowser(pos.coords.latitude, pos.coords.longitude),
      () => setGpsError(),
      { timeout: 8000 }
    );
  };

  const handleLogin = () => {
    login(nameInput);
    requestBrowserGps();
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 640 / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        updateDraft({
          photo: canvas.toDataURL("image/jpeg", 0.7),
          size: file.size,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleJumpTo3D = (report: MobileReport) => {
    focusMobileReportIn3D(report);
    if (docked) {
      showToast("تم توجيه الخريطة 3D مباشرة");
    } else if (!embedded) {
      setMobileDockLayout("docked");
    }
  };

  const pickQuickBabEzzouarSpot = (
    spot: (typeof BAB_EZZOUAR_QUICK_SPOTS)[number]
  ) => {
    const res = verifyBabEzzouarGps(spot.lat, spot.lng);
    goToGpsDirect(spot.lat, spot.lng, spot.zone);
    setGpsFromMapPick(
      res.lat,
      res.lng,
      res.localCoords[0],
      res.localCoords[1],
      spot.zone
    );
    showToast(`تم تحديد ${spot.label} وتوجيه الخريطة 3D`);
  };

  const switchTab = (nextTab: typeof tab, mineViewFilter?: CitizenMineFilter) => {
    setTab(nextTab);
    if (mineViewFilter) setMineFilter(mineViewFilter);
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const switchEmpTab = (nextEmpTab: EmployeeTab) => {
    setEmpTab(nextEmpTab);
    setEmpKpiFilter("none");
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const points = me ? users[me] || 0 : 0;
  const unreadAlerts = me
    ? alerts.filter((a) => a.to.includes(me) && !a.read).length
    : 0;

  const isCitizen = mode === "c";
  const showBrandedStatusBar = !isCitizen || (Boolean(me) && !onb);

  const nearReports = [...reports].sort((a, b) => b.score - a.score);
  const myReports = [...reports]
    .filter((r) => r.author === me || r.voters.includes(me))
    .reverse();
  const myPendingCount = myReports.filter(
    (r) => r.status === "قيد الانتظار"
  ).length;
  const mySolvedCount = myReports.filter((r) => r.status === "تم الحل").length;
  const myRejectedCount = myReports.filter((r) => r.status === "مرفوض").length;

  const filteredMyReports = myReports.filter((r) => {
    if (mineFilter === "waiting") return r.status === "قيد الانتظار";
    if (mineFilter === "solved") return r.status === "تم الحل";
    if (mineFilter === "rejected") return r.status === "مرفوض";
    return true;
  });

  const lastSubmittedReport =
    lastSubmittedReportId != null
      ? reports.find((r) => r.id === lastSubmittedReportId)
      : reports[reports.length - 1];

  const myAlerts = me
    ? [...alerts].filter((a) => a.to.includes(me)).reverse()
    : [];

  const level = getMobileUserLevel(points);
  const badges = getMobileUserBadges(reports, me, points);

  const dupList = findDuplicateMobileReports(
    reports,
    draft.cat,
    gps,
    draft.other
  );
  const mineDuplicate = dupList.find((x) => x.author === me);

  // Employee queue metrics & filtering inside unified mobile layout
  const pendingQueueCount = reports.filter(isPendingVerification).length;
  const waitingCount = reports.filter((r) => r.status === "قيد الانتظار").length;
  const urgentCount = reports.filter((r) => r.score >= 70).length;
  const fixedCount = reports.filter((r) => r.fixed).length;

  const sortedEmployeeReports = [...reports].sort(
    (a, b) =>
      Number(isPendingVerification(b)) - Number(isPendingVerification(a)) ||
      Number(a.status !== "قيد الانتظار") -
        Number(b.status !== "قيد الانتظار") ||
      b.score - a.score
  );

  const displayedEmployeeReports = sortedEmployeeReports.filter((r) => {
    if (empKpiFilter === "pending") return isPendingVerification(r);
    if (empKpiFilter === "waiting") return r.status === "قيد الانتظار";
    if (empKpiFilter === "urgent") return r.score >= 70;
    if (empKpiFilter === "fixed") return Boolean(r.fixed);
    if (empTab === "queue") {
      return isPendingVerification(r) || r.status === "قيد الانتظار";
    }
    if (empTab === "urgent") return r.score >= 70;
    return true;
  });

  const handleKpiToggle = (filter: EmployeeKpiFilter) => {
    setEmpTab("all");
    setEmpKpiFilter((prev) => (prev === filter ? "none" : filter));
  };

  return (
    <div
      className={`mt-stage ${embedded ? "embedded" : ""} ${
        docked ? "docked" : ""
      }`}
    >
      {/* External Phone Simulator Mode Switcher (RTL Arabic, Zero Emojis) */}
      <div className="mt-stage-bar" dir="rtl">
        <div className="mt-stage-modes">
          <button
            type="button"
            className={isCitizen ? "on" : ""}
            onClick={() => setMode("c")}
          >
            <Smartphone size={14} aria-hidden="true" />
            <span>المواطن</span>
          </button>
          <button
            type="button"
            className={!isCitizen ? "on" : ""}
            onClick={() => setMode("m")}
          >
            <ShieldCheck size={14} aria-hidden="true" />
            <span>موظف البلدية</span>
          </button>
        </div>

        <div className="mt-stage-utils">
          <button
            type="button"
            className="mt-icon-util"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            title={theme === "light" ? "الوضع الداكن" : "الوضع الفاتح"}
            aria-label="تغيير المظهر"
          >
            {theme === "light" ? <Moon size={14} /> : <Sun size={14} />}
          </button>

          {embedded ? (
            <button
              type="button"
              className="mt-icon-util"
              onClick={() => setMobileAppOpen(true)}
              title="عرض الهاتف بجانب المشهد 3D"
              aria-label="تثبيت بجانب الخريطة 3D"
            >
              <Maximize2 size={14} />
            </button>
          ) : (
            <>
              <button
                type="button"
                className="mt-icon-util"
                onClick={() =>
                  setMobileDockLayout(
                    mobileDockLayout === "docked" ? "centered" : "docked"
                  )
                }
                title={
                  mobileDockLayout === "docked"
                    ? "تكبير وسط الشاشة"
                    : "عرض بجانب الخريطة 3D"
                }
                aria-label="تبديل نمط العرض مع الخريطة"
              >
                {mobileDockLayout === "docked" ? (
                  <Maximize2 size={14} />
                ) : (
                  <Minimize2 size={14} />
                )}
              </button>
              <button
                type="button"
                className="mt-icon-util"
                onClick={() => setMobileAppOpen(false)}
                title="إغلاق"
                aria-label="إغلاق تطبيق الهاتف"
              >
                <X size={15} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Unified Realistic Smartphone Chassis for BOTH Citizen & Municipal Employee */}
      <div className="mt-device-frame">
        <span className="mt-hw-btn mt-hw-mute" aria-hidden="true" />
        <span className="mt-hw-btn mt-hw-vol-up" aria-hidden="true" />
        <span className="mt-hw-btn mt-hw-vol-down" aria-hidden="true" />
        <span className="mt-hw-btn mt-hw-power" aria-hidden="true" />

        <div className="mt-device-bezel">
          <div className="mt-proto-root" data-mt-theme={theme} dir="rtl">
            <div className="mt-screen-glare" aria-hidden="true" />

            {/* Phone Status Bar + Dynamic Island */}
            <div
              className={`mt-phone-statusbar ${
                showBrandedStatusBar ? "branded" : ""
              }`}
              dir="ltr"
            >
              <span className="mt-status-time">{nowTime}</span>

              <div className="mt-dynamic-island" aria-hidden="true">
                <span className="mt-island-sensor" />
                <span className="mt-island-lens" />
              </div>

              <div className="mt-status-icons" aria-hidden="true">
                <Signal size={12} />
                <Wifi size={12} />
                <BatteryFull size={15} />
              </div>
            </div>

            {isCitizen ? (
              !me ? (
                <div className="mt-scroll-viewport" ref={scrollRef}>
                  <div className="mt-main" style={{ paddingTop: 22 }}>
                    <div className="mt-logo" style={{ color: "var(--mt-link)" }}>
                      توأم المدينة
                    </div>
                    <h1 style={{ fontSize: 23, marginTop: 10 }}>
                      مدينتك تتحسن عندما تبلغ عنها.
                    </h1>
                    <p className="mt-sub">
                      سجل الدخول للإبلاغ عن مشكلة في حيك مع ربط مباشر بالتوأم
                      ثلاثي الأبعاد.
                    </p>
                    <div>
                      <label className="mt-label" htmlFor="mt-login-name">
                        الاسم
                      </label>
                      <input
                        id="mt-login-name"
                        className="mt-input"
                        type="text"
                        placeholder="أحمد"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleLogin();
                        }}
                      />
                    </div>
                    <div>
                      <label className="mt-label" htmlFor="mt-login-pw">
                        كلمة المرور
                      </label>
                      <input
                        id="mt-login-pw"
                        className="mt-input"
                        type="password"
                        placeholder="••••••••"
                        value={pwInput}
                        onChange={(e) => setPwInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleLogin();
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      className="mt-btn"
                      onClick={handleLogin}
                    >
                      تسجيل الدخول
                    </button>
                    <p className="mt-meta">
                      تجربة: أي اسم يعمل. جرب اسمين مختلفين لاختبار زر «أنا
                      أيضاً».
                    </p>
                  </div>
                </div>
              ) : onb ? (
                <div className="mt-scroll-viewport" ref={scrollRef}>
                  <div className="mt-main" style={{ paddingTop: 22 }}>
                    <h1 style={{ fontSize: 24 }}>مرحبا {me}</h1>
                    <p className="mt-sub">ثلاث خطوات بسيطة لتحسين حيك.</p>
                    {ONBOARDING_CARDS.map(({ key, title, body, Icon }) => (
                      <div key={key} className="mt-card mt-row">
                        <span style={{ color: "var(--mt-link)", paddingTop: 2 }}>
                          <Icon size={21} aria-hidden="true" />
                        </span>
                        <div>
                          <h3>{title}</h3>
                          <p className="mt-meta">{body}</p>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="mt-btn"
                      onClick={finishOnboarding}
                    >
                      ابدأ الآن
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <header className="mt-hd">
                    <div className="mt-logo">
                      توأم المدينة
                      <span className="mt-sync-pill">
                        <span className="mt-sync-dot" aria-hidden="true" />
                        3D مباشر
                      </span>
                    </div>
                    <div className="mt-hr">
                      <span className="mt-pts">{points} نقطة</span>
                      <button
                        type="button"
                        className="mt-bell"
                        onClick={() => switchTab("alerts")}
                        aria-label="الإشعارات"
                      >
                        <Bell size={18} aria-hidden="true" />
                        {unreadAlerts > 0 && <i>{unreadAlerts}</i>}
                      </button>
                    </div>
                  </header>

                  <div className="mt-scroll-viewport" ref={scrollRef}>
                    <div className="mt-main">
                      {tab === "near" && (
                        <>
                          <div>
                            <h2>حولي</h2>
                            <p className="mt-sub">
                              هل ترى نفس المشكلة؟ اضغط على «أنا أيضاً» أو اعرضها
                              مباشرة في الذكاء الاصطناعي والخريطة.
                            </p>
                          </div>
                          {nearReports.map((r) => (
                            <CitizenReportCard
                              key={r.id}
                              report={r}
                              onJumpTo3D={handleJumpTo3D}
                              onOpenAiLab={openReportInAiLab}
                              extra={
                                <VoteAction report={r} me={me} onVote={vote} />
                              }
                            />
                          ))}
                        </>
                      )}

                      {/* STEP 1: PHOTO + CATEGORY + VISIBLE DESCRIPTION */}
                      {tab === "new" && step === 1 && (
                        <>
                          <h2>إبلاغ عن مشكلة</h2>
                          <div className="mt-steps">
                            <div className="mt-sbar">
                              <i style={{ width: "33.3%" }} />
                            </div>
                            <span>الخطوة 1 من 3 · الصورة والتفاصيل</span>
                          </div>

                          <label
                            className="mt-photo"
                            htmlFor="mt-file-photo"
                            style={{ minHeight: 120, padding: 10 }}
                          >
                            {draft.photo ? (
                              <img
                                src={draft.photo}
                                alt="صورتك"
                                style={{ maxHeight: 150 }}
                              />
                            ) : (
                              <>
                                <Camera size={32} aria-hidden="true" />
                                <b>التقط أو اختر صورة</b>
                                <span>
                                  سيتم طمس الوجوه واللوحات تلقائياً قبل التحليل.
                                </span>
                              </>
                            )}
                          </label>
                          <input
                            id="mt-file-photo"
                            type="file"
                            accept="image/*"
                            capture="environment"
                            style={{ display: "none" }}
                            onChange={handlePhotoUpload}
                          />

                          <div>
                            <span className="mt-meta">
                              أو اختر نموذجاً ميدانياً جاهزاً (1 نقرة):
                            </span>
                            <div className="mt-sample-grid">
                              {SAMPLE_PHOTOS.map((sample) => (
                                <button
                                  key={sample.label}
                                  type="button"
                                  className={`mt-sample-btn ${
                                    draft.photo === sample.url ? "on" : ""
                                  }`}
                                  onClick={() =>
                                    updateDraft({
                                      photo: sample.url,
                                      size: sample.simulatedSize,
                                      cat: draft.cat ?? sample.cat,
                                      desc:
                                        (draft.desc ?? "").trim().length > 0
                                          ? draft.desc
                                          : sample.desc,
                                    })
                                  }
                                >
                                  <img src={sample.url} alt={sample.label} />
                                  <span>{sample.label}</span>
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className="mt-label">الفئة (إلزامي)</label>
                            <div className="mt-chips">
                              {MOBILE_CATEGORY_KEYS.map((c) => (
                                <button
                                  key={c}
                                  type="button"
                                  className={`mt-chip ${
                                    draft.cat === c ? "on" : ""
                                  }`}
                                  onClick={() =>
                                    updateDraft({ cat: c, other: false })
                                  }
                                >
                                  {c}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label
                              className="mt-label"
                              htmlFor="mt-draft-desc"
                            >
                              وصف المشكلة
                            </label>
                            <textarea
                              id="mt-draft-desc"
                              className="mt-textarea"
                              style={{ minHeight: 56, marginTop: 0 }}
                              placeholder="اكتب وصفاً قصيراً أو اختر جاهزاً أدناه..."
                              value={draft.desc ?? ""}
                              onChange={(e) =>
                                updateDraft({ desc: e.target.value })
                              }
                            />
                            <div className="mt-chips" style={{ marginTop: 6 }}>
                              {QUICK_DESC_SNIPPETS.map((txt) => (
                                <button
                                  key={txt}
                                  type="button"
                                  className="mt-chip"
                                  style={{ fontSize: 11.5, minHeight: 28 }}
                                  onClick={() => updateDraft({ desc: txt })}
                                >
                                  {txt}
                                </button>
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            className="mt-btn"
                            disabled={!(draft.photo && draft.cat)}
                            onClick={() => {
                              if (!gps) {
                                pickQuickBabEzzouarSpot(
                                  BAB_EZZOUAR_QUICK_SPOTS[2]
                                );
                              }
                              setStep(2);
                            }}
                          >
                            التالي : تحديد الموقع على الخريطة
                          </button>
                        </>
                      )}

                      {/* STEP 2: LOCATION + INTERACTIVE BAB EZZOUAR MAP */}
                      {tab === "new" && step === 2 && (
                        <>
                          <h2>تحديد الموقع</h2>
                          <div className="mt-steps">
                            <div className="mt-sbar">
                              <i style={{ width: "66.6%" }} />
                            </div>
                            <span>الخطوة 2 من 3 · الموقع GPS</span>
                          </div>

                          <div className="mt-card">
                            <label className="mt-label">
                              الموقع المتصل بالتوأم 3D
                            </label>
                            {gps ? (
                              <span className="mt-done">
                                <Check size={16} aria-hidden="true" />
                                {gps.t}
                              </span>
                            ) : (
                              <button
                                type="button"
                                className="mt-btn sm"
                                onClick={requestBrowserGps}
                              >
                                تفعيل GPS الهاتف
                              </button>
                            )}

                            {gps && !gps.inBabEzzouar && (
                              <p
                                className="mt-meta"
                                style={{
                                  marginTop: 6,
                                  color: "var(--mt-warn)",
                                }}
                              >
                                موقع المتصفح خارج باب الزوار؛ اختر نقطة أدناه أو
                                سيتم ربط البلاغ تلقائياً بقطاع حي 8 ماي في
                                المنصة.
                              </p>
                            )}
                            {gpsErr && !gps && (
                              <p className="mt-meta" style={{ marginTop: 6 }}>
                                اختر موقعاً سريعاً أدناه أو انقر على الخريطة.
                              </p>
                            )}

                            <div style={{ marginTop: 10 }}>
                              <span className="mt-meta">
                                نقاط سريعة متصلة بالمشهد 3D:
                              </span>
                              <div className="mt-chips" style={{ marginTop: 5 }}>
                                {BAB_EZZOUAR_QUICK_SPOTS.map((spot) => (
                                  <button
                                    key={spot.id}
                                    type="button"
                                    className={`mt-chip ${
                                      gps?.lat.toFixed(4) ===
                                      spot.lat.toFixed(4)
                                        ? "on"
                                        : ""
                                    }`}
                                    onClick={() =>
                                      pickQuickBabEzzouarSpot(spot)
                                    }
                                  >
                                    <MapPin size={12} aria-hidden="true" />
                                    {spot.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div id="map" className="mt-map-slot" dir="ltr">
                            <div className="mt-map-slot-head" dir="rtl">
                              <span>خريطة باب الزوار التفاعلية</span>
                              <button
                                type="button"
                                className="mt-map-toggle-btn"
                                onClick={() => setMapExpanded((v) => !v)}
                              >
                                {mapExpanded ? (
                                  <>
                                    إخفاء{" "}
                                    <ChevronUp
                                      size={11}
                                      style={{ verticalAlign: -2 }}
                                    />
                                  </>
                                ) : (
                                  <>
                                    فتح الخريطة{" "}
                                    <ChevronDown
                                      size={11}
                                      style={{ verticalAlign: -2 }}
                                    />
                                  </>
                                )}
                              </button>
                            </div>
                            {mapExpanded && (
                              <MapsDirectWidget
                                compact
                                onValidPick={(lat, lng, x, z) => {
                                  setGpsFromMapPick(lat, lng, x, z);
                                  showToast("تم تحديد الموقع داخل باب الزوار");
                                }}
                              />
                            )}
                          </div>

                          {dupList.length > 0 && (
                            <div className="mt-note">
                              <b>مبلغ عنه بالقرب منك</b>
                              <p
                                className="mt-meta"
                                style={{ margin: "4px 0 8px" }}
                              >
                                تجنب التكرار: أكد نفس البلاغ بدلاً من إرسال بلاغ
                                جديد.
                              </p>
                              {dupList.map((r) => (
                                <div
                                  key={r.id}
                                  className="mt-act"
                                  style={{ margin: "0 0 8px" }}
                                >
                                  <span className="mt-grow">
                                    {r.desc} · {r.n} تأكيد
                                  </span>
                                  {r.author === me ? (
                                    <span className="mt-meta">بلاغك</span>
                                  ) : (
                                    <VoteAction
                                      report={r}
                                      me={me}
                                      onVote={vote}
                                    />
                                  )}
                                </div>
                              ))}
                              {!mineDuplicate && (
                                <button
                                  type="button"
                                  className="mt-btn ghost sm"
                                  onClick={() => updateDraft({ other: true })}
                                >
                                  ليست نفس المشكلة
                                </button>
                              )}
                            </div>
                          )}

                          <button
                            type="button"
                            className="mt-btn"
                            disabled={!(gps && draft.cat && !mineDuplicate)}
                            onClick={() => setStep(3)}
                          >
                            التالي : مراجعة وإرسال
                          </button>
                          <button
                            type="button"
                            className="mt-btn ghost"
                            onClick={() => setStep(1)}
                          >
                            رجوع للصورة والفئة
                          </button>
                        </>
                      )}

                      {/* STEP 3: REVIEW + SEND TO PLATFORM AI */}
                      {tab === "new" && step === 3 && (
                        <>
                          <h2>مراجعة وإرسال للذكاء الاصطناعي</h2>
                          <div className="mt-steps">
                            <div className="mt-sbar">
                              <i style={{ width: "100%" }} />
                            </div>
                            <span>الخطوة 3 من 3 · تأكيد الإرسال</span>
                          </div>

                          <div className="mt-card">
                            <div className="mt-row">
                              <div className="mt-thumb">
                                {draft.photo && (
                                  <img src={draft.photo} alt="" />
                                )}
                              </div>
                              <div className="mt-grow">
                                <h3>{draft.cat}</h3>
                                <p className="mt-meta">
                                  {(draft.desc ?? "").trim() ||
                                    "مشكلة مبلغ عنها في الميدان"}
                                </p>
                                <p className="mt-meta">{gps?.t}</p>
                              </div>
                            </div>

                            <div className="mt-ai-box" style={{ marginTop: 10 }}>
                              <div className="mt-ai-top">
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 5,
                                  }}
                                >
                                  <Sparkles size={13} aria-hidden="true" />
                                  الربط التلقائي بالمنصة والذكاء الاصطناعي
                                </span>
                              </div>
                              <div className="mt-meta" style={{ fontSize: 12 }}>
                                عند الإرسال، يتم استلام الطلب في صفحة الذكاء
                                الاصطناعي (Page IA) وقائمة الإدارة مع ربطه
                                بالخريطة 3D.
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            className="mt-btn"
                            onClick={() => submitReport(draft.desc)}
                          >
                            إرسال إلى الذكاء والمنصة (+10 نقاط)
                          </button>
                          <button
                            type="button"
                            className="mt-btn ghost"
                            onClick={() => setStep(2)}
                          >
                            تعديل الموقع
                          </button>
                        </>
                      )}

                      {/* STEP 4: LIVE AI & PLATFORM RECEIPT WITH DIRECT ACTIONS */}
                      {tab === "new" && step === 4 && (
                        <>
                          <div
                            className="mt-card"
                            style={{ textAlign: "center", padding: "18px 14px" }}
                          >
                            <div style={{ color: "var(--mt-ok)" }}>
                              <CheckCircle2 size={32} aria-hidden="true" />
                            </div>
                            <h2 style={{ margin: "6px 0" }}>
                              تم استلام طلبك في المنصة
                            </h2>
                            {lastSubmittedReport?.twinReportId && (
                              <div style={{ margin: "6px 0" }}>
                                <span className="mt-twin-chip">
                                  ملف رقم : {lastSubmittedReport.twinReportId}
                                </span>
                              </div>
                            )}
                            <p className="mt-sub">
                              تم منحك +10 نقاط. استلم الذكاء الاصطناعي البلاغ (
                              {lastSubmittedReport?.ai.cat ?? draft.cat} · ثقة{" "}
                              {lastSubmittedReport?.ai.conf ?? 85}%) وهو الآن قيد
                              الانتظار في المنصة.
                            </p>
                          </div>

                          {lastSubmittedReport && (
                            <div className="mt-card" style={{ display: "grid", gap: 8 }}>
                              <div className="mt-label">
                                مشاهدة البلاغ المستلم الآن في المنصة:
                              </div>
                              <button
                                type="button"
                                className="mt-btn"
                                onClick={() =>
                                  openReportInAiLab(lastSubmittedReport.id)
                                }
                              >
                                <Brain size={15} aria-hidden="true" />
                                رؤية البلاغ في صفحة الذكاء (Page IA)
                              </button>
                              <button
                                type="button"
                                className="mt-btn subtle"
                                onClick={() =>
                                  openReportInAdmin(lastSubmittedReport.id)
                                }
                              >
                                <Box size={15} aria-hidden="true" />
                                فتح في قائمة الإدارة + الخريطة 3D
                              </button>
                            </div>
                          )}

                          <button
                            type="button"
                            className="mt-btn ghost"
                            onClick={() => switchTab("mine", "waiting")}
                          >
                            متابعة في قائمة الانتظار (بلاغاتي)
                          </button>
                        </>
                      )}

                      {/* MY DEMANDS + PENDING QUEUE TRACKER */}
                      {tab === "mine" && (
                        <>
                          <div>
                            <h2>بلاغاتي وطلبات الانتظار</h2>
                            <p className="mt-sub">
                              تتبع الطلبات المرسلة والمستلمة من طرف الذكاء
                              الاصطناعي لحظة بلحظة.
                            </p>
                          </div>

                          <div className="mt-filter-row">
                            <button
                              type="button"
                              className={`mt-chip ${
                                mineFilter === "all" ? "on" : ""
                              }`}
                              onClick={() => setMineFilter("all")}
                            >
                              الكل ({myReports.length})
                            </button>
                            <button
                              type="button"
                              className={`mt-chip ${
                                mineFilter === "waiting" ? "on" : ""
                              }`}
                              onClick={() => setMineFilter("waiting")}
                            >
                              قيد الانتظار ({myPendingCount})
                            </button>
                            <button
                              type="button"
                              className={`mt-chip ${
                                mineFilter === "solved" ? "on" : ""
                              }`}
                              onClick={() => setMineFilter("solved")}
                            >
                              تم الحل ({mySolvedCount})
                            </button>
                            <button
                              type="button"
                              className={`mt-chip ${
                                mineFilter === "rejected" ? "on" : ""
                              }`}
                              onClick={() => setMineFilter("rejected")}
                            >
                              مرفوض ({myRejectedCount})
                            </button>
                          </div>

                          {filteredMyReports.length > 0 ? (
                            filteredMyReports.map((r) => (
                              <CitizenReportCard
                                key={r.id}
                                report={r}
                                extra={null}
                                showPipeline
                                onJumpTo3D={handleJumpTo3D}
                                onOpenAiLab={openReportInAiLab}
                              />
                            ))
                          ) : (
                            <div className="mt-empty">
                              لا توجد طلبات في هذه القائمة.
                              <br />
                              أبلغ عن مشكلة أو أكد بلاغاً قائماً.
                            </div>
                          )}
                        </>
                      )}

                      {tab === "alerts" && (
                        <>
                          <div>
                            <h2>الإشعارات</h2>
                          </div>
                          {myAlerts.length > 0 ? (
                            myAlerts.map((a) => (
                              <div key={a.id} className="mt-card">
                                <h3
                                  style={{
                                    color: a.bad
                                      ? "var(--mt-bad)"
                                      : "var(--mt-ok)",
                                  }}
                                >
                                  {a.t}
                                </h3>
                                <p className="mt-meta">{a.d}</p>
                              </div>
                            ))
                          ) : (
                            <div className="mt-empty">
                              لا توجد إشعارات.
                              <br />
                              سيتم إشعارك فور معالجة البلدية لبلاغاتك.
                            </div>
                          )}
                        </>
                      )}

                      {tab === "profile" && (
                        <>
                          <div>
                            <h2>{me}</h2>
                          </div>
                          <div className="mt-card">
                            <div
                              className="mt-row"
                              style={{ justifyContent: "space-between" }}
                            >
                              {level.title ? <h3>{level.title}</h3> : <span />}
                              <b>{points} نقطة</b>
                            </div>
                            <div className="mt-lv">
                              <i style={{ width: `${level.progressPct}%` }} />
                            </div>
                            <p className="mt-meta">
                              +10 لكل بلاغ · +2 لزر «أنا أيضاً» · +20 عند الحل
                            </p>
                          </div>

                          <div className="mt-card">
                            <h3 style={{ marginBottom: 10 }}>الأوسمة</h3>
                            <div className="mt-bd">
                              {badges.map((b) => (
                                <span
                                  key={b.label}
                                  className={`mt-bg ${b.earned ? "on" : ""}`}
                                >
                                  {b.label}
                                </span>
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            className="mt-btn ghost"
                            onClick={logout}
                          >
                            تسجيل الخروج
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </>
              )
            ) : (
              /* Native Smartphone Municipal Inspector App (RTL Arabic) */
              <>
                <header className="mt-hd">
                  <div className="mt-logo">
                    توأم المدينة
                    <span className="mt-role-tag">موظف</span>
                  </div>
                  <span className="mt-sync-pill">
                    <span className="mt-sync-dot" aria-hidden="true" />
                    مزامنة 3D
                  </span>
                </header>

                <div className="mt-scroll-viewport" ref={scrollRef}>
                  <div className="mt-main">
                    {empTab === "dev" ? (
                      <>
                        <div>
                          <h2>ملاحظات نموذج الذكاء</h2>
                          <p className="mt-sub">
                            أخطاء التحليل المرسلة إلى فريق التطوير لإعادة
                            التدريب.
                          </p>
                        </div>

                        {devReports.length > 0 ? (
                          devReports.map((d, idx) => (
                            <div key={`${d.id}-${idx}`} className="mt-card">
                              <div
                                className="mt-row"
                                style={{ justifyContent: "space-between" }}
                              >
                                <h3>ملف #{d.id}</h3>
                                <span className="mt-pill p-m">أرسل للتطوير</span>
                              </div>
                              <p className="mt-meta" style={{ marginTop: 4 }}>
                                الفئة الحقيقية: <b>{d.cat}</b> · قراءة الذكاء:{" "}
                                <b>{d.ai.cat}</b> ({d.ai.conf} %)
                              </p>
                            </div>
                          ))
                        ) : (
                          <div className="mt-empty">
                            لم يتم الإبلاغ عن أي خطأ في الذكاء الاصطناعي حالياً.
                          </div>
                        )}

                        <button
                          type="button"
                          className="mt-btn ghost"
                          onClick={() => switchEmpTab("queue")}
                        >
                          العودة إلى قائمة المراجعة
                        </button>
                      </>
                    ) : (
                      <>
                        <div>
                          <h2>الإشراف الميداني بالذكاء الاصطناعي</h2>
                          <p className="mt-sub">
                            كل إجراء هنا يظهر فوراً على التوأم الرقمي 3D لباب
                            الزوار.
                          </p>
                        </div>

                        {/* Interactive 2x2 Mobile KPI Cards */}
                        <div className="mt-stats-2x2">
                          <button
                            type="button"
                            className={`mt-stat-card ${
                              empKpiFilter === "pending" ? "on" : ""
                            }`}
                            onClick={() => handleKpiToggle("pending")}
                          >
                            <div>
                              <b>{pendingQueueCount}</b>
                              <span>للمراجعة</span>
                            </div>
                            <AlertTriangle
                              size={18}
                              style={{ color: "var(--mt-warn)" }}
                              aria-hidden="true"
                            />
                          </button>

                          <button
                            type="button"
                            className={`mt-stat-card ${
                              empKpiFilter === "waiting" ? "on" : ""
                            }`}
                            onClick={() => handleKpiToggle("waiting")}
                          >
                            <div>
                              <b>{waitingCount}</b>
                              <span>قيد الانتظار</span>
                            </div>
                            <ClipboardList
                              size={18}
                              style={{ color: "var(--mt-link)" }}
                              aria-hidden="true"
                            />
                          </button>

                          <button
                            type="button"
                            className={`mt-stat-card ${
                              empKpiFilter === "urgent" ? "on" : ""
                            }`}
                            onClick={() => handleKpiToggle("urgent")}
                          >
                            <div>
                              <b>{urgentCount}</b>
                              <span>عاجل</span>
                            </div>
                            <Sparkles
                              size={18}
                              style={{ color: "var(--mt-bad)" }}
                              aria-hidden="true"
                            />
                          </button>

                          <button
                            type="button"
                            className={`mt-stat-card ${
                              empKpiFilter === "fixed" ? "on" : ""
                            }`}
                            onClick={() => handleKpiToggle("fixed")}
                          >
                            <div>
                              <b>{fixedCount}</b>
                              <span>تم التصحيح</span>
                            </div>
                            <CheckCircle2
                              size={18}
                              style={{ color: "var(--mt-ok)" }}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        {empKpiFilter !== "none" && (
                          <div
                            className="mt-row"
                            style={{
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <span className="mt-meta">
                              التصفية النشطة:{" "}
                              <b>
                                {empKpiFilter === "pending"
                                  ? "للمراجعة"
                                  : empKpiFilter === "waiting"
                                    ? "قيد الانتظار"
                                    : empKpiFilter === "urgent"
                                      ? "عاجل"
                                      : "تم التصحيح"}
                              </b>
                            </span>
                            <button
                              type="button"
                              className="mt-chip"
                              onClick={() => setEmpKpiFilter("none")}
                            >
                              إعادة ضبط
                            </button>
                          </div>
                        )}

                        {displayedEmployeeReports.length > 0 ? (
                          displayedEmployeeReports.map((r) => (
                            <EmployeeReportCard
                              key={r.id}
                              report={r}
                              opened={openedIds.includes(r.id)}
                              onToggleOpen={toggleOpened}
                              onFix={fixReport}
                              onSetStatus={setReportStatus}
                              onAccept={acceptReport}
                              onFlagDev={flagDevError}
                              onJumpTo3D={handleJumpTo3D}
                              onOpenAiLab={openReportInAiLab}
                            />
                          ))
                        ) : (
                          <div className="mt-empty">
                            لا توجد بلاغات في هذه القائمة.
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Bottom Navigation Docked Inside Phone Viewport */}
            {isCitizen && me && !onb && (
              <nav className="mt-nav" aria-label="تنقل المواطن">
                <div className="mt-nav-inner">
                  <button
                    type="button"
                    className={tab === "near" ? "on" : ""}
                    onClick={() => switchTab("near")}
                  >
                    <MapPin size={19} aria-hidden="true" />
                    حولي
                  </button>
                  <button
                    type="button"
                    className={`fab ${tab === "new" ? "on" : ""}`}
                    onClick={() => switchTab("new")}
                  >
                    <span>
                      <Camera size={20} aria-hidden="true" />
                    </span>
                    إبلاغ
                  </button>
                  <button
                    type="button"
                    className={tab === "mine" ? "on" : ""}
                    onClick={() => switchTab("mine")}
                  >
                    <ClipboardList size={19} aria-hidden="true" />
                    {myPendingCount > 0 && (
                      <span className="mt-nav-badge">{myPendingCount}</span>
                    )}
                    بلاغاتي
                  </button>
                  <button
                    type="button"
                    className={tab === "profile" ? "on" : ""}
                    onClick={() => switchTab("profile")}
                  >
                    <User size={19} aria-hidden="true" />
                    حسابي
                  </button>
                </div>
              </nav>
            )}

            {!isCitizen && (
              <nav className="mt-nav" aria-label="تنقل الموظف">
                <div className="mt-nav-inner">
                  <button
                    type="button"
                    className={empTab === "queue" ? "on" : ""}
                    onClick={() => switchEmpTab("queue")}
                  >
                    <ShieldCheck size={19} aria-hidden="true" />
                    {pendingQueueCount > 0 && (
                      <span className="mt-nav-badge">{pendingQueueCount}</span>
                    )}
                    قائمة الذكاء
                  </button>
                  <button
                    type="button"
                    className={empTab === "all" ? "on" : ""}
                    onClick={() => switchEmpTab("all")}
                  >
                    <Layers size={19} aria-hidden="true" />
                    الكل ({reports.length})
                  </button>
                  <button
                    type="button"
                    className={empTab === "urgent" ? "on" : ""}
                    onClick={() => switchEmpTab("urgent")}
                  >
                    <AlertTriangle size={19} aria-hidden="true" />
                    عاجل ({urgentCount})
                  </button>
                  <button
                    type="button"
                    className={empTab === "dev" ? "on" : ""}
                    onClick={() => switchEmpTab("dev")}
                  >
                    <Bug size={19} aria-hidden="true" />
                    {devReports.length > 0 && (
                      <span className="mt-nav-badge">{devReports.length}</span>
                    )}
                    أخطاء AI
                  </button>
                </div>
              </nav>
            )}

            {/* Authentic Home Gesture Indicator Pill */}
            <div
              className={`mt-home-bar-wrap ${
                !isCitizen || (Boolean(me) && !onb) ? "card-bg" : ""
              }`}
              aria-hidden="true"
            >
              <span className="mt-home-bar" />
            </div>

            {toastMsg && (
              <div className="mt-toast" role="status" aria-live="polite">
                {toastMsg}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Floating docked host over the 3D scene canvas (side-by-side live view).
 */
export function MobileAppPrototypeDock() {
  const mobileAppOpen = useUrbanStore((state) => state.mobileAppOpen);
  const mobileDockLayout = useUrbanStore((state) => state.mobileDockLayout);

  if (!mobileAppOpen || mobileDockLayout !== "docked") return null;

  return (
    <div
      className="mt-dock-host"
      role="region"
      aria-label="تطبيق توأم المدينة بجانب المشهد ثلاثي الأبعاد"
    >
      <MobileAppPrototype docked />
    </div>
  );
}

/**
 * Centered backdrop modal when the user chooses centered focus layout.
 */
export function MobileAppPrototypeModal() {
  const mobileAppOpen = useUrbanStore((state) => state.mobileAppOpen);
  const mobileDockLayout = useUrbanStore((state) => state.mobileDockLayout);
  const setMobileAppOpen = useUrbanStore((state) => state.setMobileAppOpen);

  useEffect(() => {
    if (!mobileAppOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileAppOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileAppOpen, setMobileAppOpen]);

  if (!mobileAppOpen || mobileDockLayout !== "centered") return null;

  return (
    <div
      className="mt-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="تطبيق توأم المدينة على الهاتف"
      onClick={() => setMobileAppOpen(false)}
    >
      <div onClick={(e) => e.stopPropagation()}>
        <MobileAppPrototype />
      </div>
    </div>
  );
}
