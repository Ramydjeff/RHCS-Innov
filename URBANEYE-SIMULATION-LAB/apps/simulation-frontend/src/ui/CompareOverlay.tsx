import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, GripVertical, Play, X } from "lucide-react";
import { UI_STRINGS } from "../madina/i18n";
import type { UiLang } from "../madina/types";
import { useUrbanStore } from "../store/useUrbanStore";

interface DemoStepSpec {
  title: Record<UiLang, string>;
  caption: Record<UiLang, string>;
  selectProblemId: string | null;
  camera: { position: [number, number, number]; target: [number, number, number] };
  compareMode: "reality" | "split" | "optimized";
  splitRatio: number;
  tab: "madina" | "layers" | "updates" | "registry";
}

const DEMO_STEPS: DemoStepSpec[] = [
  {
    title: {
      fr: "1/5 · Périmètre Administratif Géoréférencé",
      en: "1/5 · Georeferenced Administrative Perimeter",
      ar: "1/5 · المحيط الإداري المحدد جغرافياً",
    },
    caption: {
      fr: "Commune de Bab Ezzouar (Daïra Dar El Beïda, Wilaya d'Alger) · Carte 3D complète calée sur WGS84 sans trafic ni foule simulée.",
      en: "Bab Ezzouar Municipality (Dar El Beida District, Algiers) · Complete WGS84-aligned 3D twin without simulated vehicles or crowds.",
      ar: "بلدية باب الزوار (دائرة الدار البيضاء، ولاية الجزائر) · توأم رقمي ثلاثي الأبعاد كامل بدون سيارات أو حشود.",
    },
    selectProblemId: null,
    camera: { position: [225, 150, 225], target: [0, 6, 0] },
    compareMode: "reality",
    splitRatio: 1,
    tab: "madina",
  },
  {
    title: {
      fr: "2/5 · Calques Activables & Cadastre",
      en: "2/5 · Activatable GIS Layers & Footprint",
      ar: "2/5 · الطبقات القابلة للتفعيل والبيانات العقارية",
    },
    caption: {
      fr: "Activez indépendamment Voirie, Bâtiments (emprises + étages), Éclairage, Propreté, Équipements et Signalements vérifiés.",
      en: "Toggle Roads, Buildings (footprints + floors), Streetlights, Waste, Equipment, and Verified Problems independently.",
      ar: "تفعيل مستقل لطبقات الطرق، المباني، الإنارة، النظافة، التجهيزات والبلاغات المؤكدة.",
    },
    selectProblemId: null,
    camera: { position: [0, 320, 140], target: [0, 0, 0] },
    compareMode: "reality",
    splitRatio: 1,
    tab: "layers",
  },
  {
    title: {
      fr: "3/5 · Signalements Vérifiés Géolocalisés",
      en: "3/5 · Georeferenced Verified Problems",
      ar: "3/5 · البلاغات المؤكدة والمحددة جغرافياً",
    },
    caption: {
      fr: "Focus sur PROB-009 (École Primaire Sud, Road-006) : position WGS84 exacte, source vérifiée et comparaison d'aménagement.",
      en: "Focus on PROB-009 (South Primary School, Road-006): exact WGS84 coordinates, verified field source, and fix comparison.",
      ar: "التركيز على البلاغ PROB-009: إحداثيات دقيقة، مصدر ميداني مؤكد ومقارنة الحل.",
    },
    selectProblemId: "PROB-009",
    camera: { position: [70, 26, 92], target: [36, 1, 55] },
    compareMode: "split",
    splitRatio: 0.5,
    tab: "madina",
  },
  {
    title: {
      fr: "4/5 · Comparaison Réalité / Optimisé sur Voirie",
      en: "4/5 · Reality vs Optimized Street Comparison",
      ar: "4/5 · مقارنة الواقع والوضع المحسن على الطريق",
    },
    caption: {
      fr: "Sur le Boulevard Central (PROB-010), comparez les ralentisseurs non normés avec la correction géométrique conforme.",
      en: "On Boulevard Central (PROB-010), compare unaligned speedbumps against a compliant geometry fix directly on the map.",
      ar: "على الشارع المركزي، مقارنة الممهلات العشوائية بالتعديل الهندسي المطابق مباشرة على الخريطة.",
    },
    selectProblemId: "PROB-010",
    camera: { position: [120, 26, 90], target: [86, 1, 55] },
    compareMode: "split",
    splitRatio: 0.5,
    tab: "madina",
  },
  {
    title: {
      fr: "5/5 · Mise à Jour Progressive par Relevés Terrain",
      en: "5/5 · Progressive Field Survey Updates",
      ar: "5/5 · التحديث التدريجي عبر المعاينات الميدانية",
    },
    caption: {
      fr: "Intégrez progressivement les lots Cadastre/APC et nouveaux relevés terrain vérifiés avec traçabilité complète.",
      en: "Incrementally ingest authorized Cadastre/APC batches and verified field surveys with full audit traceability.",
      ar: "إدماج التحديثات الميدانية والمصادر المعتمدة تدريجياً مع تتبع كامل.",
    },
    selectProblemId: null,
    camera: { position: [195, 130, 195], target: [0, 6, 0] },
    compareMode: "reality",
    splitRatio: 1,
    tab: "updates",
  },
];

export function CompareOverlay({
  containerRef,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const draggingRef = useRef(false);

  const uiLang = useUrbanStore((state) => state.uiLang);
  const activeMiniProjectId = useUrbanStore((state) => state.activeMiniProjectId);
  const sceneCompareMode = useUrbanStore((state) => state.sceneCompareMode);
  const splitRatio = useUrbanStore((state) => state.splitRatio);
  const setSplitRatio = useUrbanStore((state) => state.setSplitRatio);
  const isAnimatingCompare = useUrbanStore((state) => state.isAnimatingCompare);
  const setIsAnimatingCompare = useUrbanStore(
    (state) => state.setIsAnimatingCompare
  );
  const demoActive = useUrbanStore((state) => state.demoActive);
  const demoStep = useUrbanStore((state) => state.demoStep);
  const setDemoStep = useUrbanStore((state) => state.setDemoStep);
  const stopDemo = useUrbanStore((state) => state.stopDemo);
  const setSceneCompareMode = useUrbanStore(
    (state) => state.setSceneCompareMode
  );
  const selectProblem = useUrbanStore((state) => state.selectProblem);
  const setDemoCameraTarget = useUrbanStore(
    (state) => state.setDemoCameraTarget
  );
  const setActiveTab = useUrbanStore((state) => state.setActiveTab);

  const strings = UI_STRINGS[uiLang];

  useEffect(() => {
    if (!isAnimatingCompare) return;
    let rafId = 0;
    const start = performance.now();
    const duration = 2200;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 0.5 - Math.cos(p * Math.PI) / 2;
      setSplitRatio(1 - eased * 0.72);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setIsAnimatingCompare(false);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isAnimatingCompare, setSplitRatio, setIsAnimatingCompare]);

  useEffect(() => {
    if (!demoActive) return;
    const spec = DEMO_STEPS[demoStep] ?? DEMO_STEPS[0];
    selectProblem(spec.selectProblemId);
    setDemoCameraTarget(spec.camera);
    setSceneCompareMode(spec.compareMode);
    setSplitRatio(spec.splitRatio);
    setActiveTab(spec.tab);
  }, [
    demoActive,
    demoStep,
    selectProblem,
    setDemoCameraTarget,
    setSceneCompareMode,
    setSplitRatio,
    setActiveTab,
  ]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const ratio = (e.clientX - rect.left) / Math.max(1, rect.width);
      setSplitRatio(ratio);
    };
    const onUp = () => {
      draggingRef.current = false;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [containerRef, setSplitRatio]);

  const currentDemo = DEMO_STEPS[demoStep] ?? DEMO_STEPS[0];

  return (
    <>
      {sceneCompareMode === "split" && (
        <div
          className="split-divider"
          style={{ left: `${splitRatio * 100}%` }}
        >
          <span className="split-badge-left">
            {activeMiniProjectId ? "SANS L'IDÉE" : strings.reality}
          </span>
          <button
            type="button"
            className="split-handle"
            aria-label="Glisser pour comparer Sans l'idée et Avec Madina Twin"
            onPointerDown={(e) => {
              e.stopPropagation();
              draggingRef.current = true;
            }}
          >
            <GripVertical size={14} />
          </button>
          <span className="split-badge-right">
            {activeMiniProjectId ? "AVEC MADINA TWIN" : strings.optimized}
          </span>
        </div>
      )}

      {demoActive && (
        <div
          className="demo-banner"
          dir={uiLang === "ar" ? "rtl" : "ltr"}
        >
          <div className="demo-banner-head">
            <span className="demo-pill">
              <Play size={11} /> BRIQUE 1 · JUMEAU 3D
            </span>
            <strong>{currentDemo.title[uiLang]}</strong>
            <button
              type="button"
              className="demo-close"
              onClick={stopDemo}
              aria-label="Fermer mode démo"
            >
              <X size={14} />
            </button>
          </div>
          <p className="demo-caption">{currentDemo.caption[uiLang]}</p>
          <div className="demo-nav">
            <button
              type="button"
              className="btn-charcoal-sm"
              disabled={demoStep === 0}
              onClick={() => setDemoStep(Math.max(0, demoStep - 1))}
            >
              {uiLang === "ar" ? (
                <ChevronRight size={12} />
              ) : (
                <ChevronLeft size={12} />
              )}{" "}
              {strings.prevBtn}
            </button>
            <span className="demo-step-dots">
              {DEMO_STEPS.map((_, idx) => (
                <i
                  key={idx}
                  className={idx === demoStep ? "active" : ""}
                  onClick={() => setDemoStep(idx)}
                />
              ))}
            </span>
            <button
              type="button"
              className="btn-burgundy-sm"
              onClick={() => {
                if (demoStep >= DEMO_STEPS.length - 1) stopDemo();
                else setDemoStep(demoStep + 1);
              }}
            >
              {demoStep >= DEMO_STEPS.length - 1
                ? strings.finishBtn
                : strings.nextBtn}{" "}
              {uiLang === "ar" ? (
                <ChevronLeft size={12} />
              ) : (
                <ChevronRight size={12} />
              )}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
