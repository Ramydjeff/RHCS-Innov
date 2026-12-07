import type { UiLang } from "./types";

export const UI_STRINGS: Record<
  UiLang,
  {
    brandName: string;
    brandSub: string;
    reality: string;
    split: string;
    optimized: string;
    demoBtn: string;
    resetBtn: string;
    isolatedBadge: string;
    fullDistrictBadge: string;
    simRunning: string;
    simReady: string;
    incidentsLabel: string;
    orbitHint: string;
    estimatedBadge: string;
    simulatedBadge: string;
    impactTitle: string;
    estimationTitle: string;
    optimizerTitle: string;
    animateCompare: string;
    travelTime: string;
    cleanliness: string;
    co2Label: string;
    peopleImpacted: string;
    planCost: string;
    districtPop: string;
    vehicleFlow: string;
    visitorsLabel: string;
    showAllBtn: string;
    lightModeHint: string;
    priorityLabel: string;
    viewLabel: string;
    presetPerspective: string;
    presetAerial: string;
    presetStreet: string;
    presetUsthb: string;
    renderLabel: string;
    renderSolid: string;
    renderBlueprint: string;
    overlaysCv: string;
    cityViewBtn: string;
    demoPill: string;
    prevBtn: string;
    nextBtn: string;
    finishBtn: string;
    cvToggle: string;
    sensorsToggle: string;
    detectionsHeader: string;
    privacyNote: string;
    sensorsHeader: string;
    tabTwin: string;
    tabDetections: string;
    tabBusiness: string;
    tabMobility: string;
    tabCitizen: string;
    tabCity: string;
    subIncidents: string;
    subLayers: string;
    subRegistry: string;
  }
> = {
  fr: {
    brandName: "Madina Twin",
    brandSub: "visionUrban · Bab Ezzouar",
    reality: "Réalité",
    split: "Comparatif",
    optimized: "Optimisé",
    demoBtn: "Démo 3 min",
    resetBtn: "Reset",
    isolatedBadge: "Bab Ezzouar · Parcelle isolée",
    fullDistrictBadge: "Bab Ezzouar · 600 × 600 m",
    simRunning: "SIMULATION EN COURS",
    simReady: "PRÊT",
    incidentsLabel: "INCIDENTS",
    orbitHint: "⟳ Orbite · Clic objet 3D",
    estimatedBadge: "ESTIMÉ",
    simulatedBadge: "SIMULÉ",
    impactTitle: "IMPACT SCORE (AVANT / APRÈS)",
    estimationTitle: "ESTIMATION IA QUARTIER",
    optimizerTitle: "PLAN D'ACTION OPTIMISÉ",
    animateCompare: "Animer transition 0 → 1",
    travelTime: "Temps trajet (est.)",
    cleanliness: "Propreté (est.)",
    co2Label: "CO₂ estimé",
    peopleImpacted: "Citoyens touchés (est.)",
    planCost: "Coût estimé plan",
    districtPop: "Population quartier",
    vehicleFlow: "Flux véhicules",
    visitorsLabel: "Visiteurs",
    showAllBtn: "Tout voir",
    lightModeHint:
      "Mode léger : chaque exemple occupe une petite parcelle 3D ; le reste de la ville reste épuré (zéro GPU dédié requis).",
    priorityLabel: "Priorité",
    viewLabel: "VUE",
    presetPerspective: "Perspective",
    presetAerial: "Aérienne",
    presetStreet: "Piétonne",
    presetUsthb: "USTHB 3D",
    renderLabel: "RENDU",
    renderSolid: "Solide",
    renderBlueprint: "Blueprint",
    overlaysCv: "Overlays CV",
    cityViewBtn: "Vue ville",
    demoPill: "DÉMO OFFLINE 3 MIN",
    prevBtn: "Précédent",
    nextBtn: "Suivant",
    finishBtn: "Terminer",
    cvToggle: "Détections CV",
    sensorsToggle: "Capteurs IoT",
    detectionsHeader: "DÉTECTIONS IA BAB EZZOUAR",
    privacyNote: "Loi 18-07 : visages et plaques floutés avant stockage.",
    sensorsHeader: "CAPTEURS & CAMÉRAS",
    tabTwin: "Twin",
    tabDetections: "CV",
    tabBusiness: "B2B",
    tabMobility: "Mobilité",
    tabCitizen: "Citoyen",
    tabCity: "Ville",
    subIncidents: "Incidents",
    subLayers: "Couches",
    subRegistry: "Registre",
  },
  en: {
    brandName: "Madina Twin",
    brandSub: "visionUrban · Bab Ezzouar",
    reality: "Reality",
    split: "Compare",
    optimized: "Optimized",
    demoBtn: "3-min Demo",
    resetBtn: "Reset",
    isolatedBadge: "Bab Ezzouar · Focused Parcel",
    fullDistrictBadge: "Bab Ezzouar · 600 × 600 m",
    simRunning: "SIMULATION ACTIVE",
    simReady: "READY",
    incidentsLabel: "INCIDENTS",
    orbitHint: "⟳ Orbit · Click 3D object",
    estimatedBadge: "ESTIMATED",
    simulatedBadge: "SIMULATED",
    impactTitle: "IMPACT SCORE (BEFORE / AFTER)",
    estimationTitle: "AI DISTRICT ESTIMATION",
    optimizerTitle: "OPTIMIZED ACTION PLAN",
    animateCompare: "Animate 0 → 1 transition",
    travelTime: "Travel time (est.)",
    cleanliness: "Cleanliness (est.)",
    co2Label: "Estimated CO₂",
    peopleImpacted: "Citizens impacted (est.)",
    planCost: "Estimated plan cost",
    districtPop: "District population",
    vehicleFlow: "Vehicle flow",
    visitorsLabel: "Visitors",
    showAllBtn: "View all",
    lightModeHint:
      "Lightweight mode: each example renders on an isolated 3D parcel while the rest of the city stays clean.",
    priorityLabel: "Priority",
    viewLabel: "VIEW",
    presetPerspective: "Perspective",
    presetAerial: "Aerial",
    presetStreet: "Street",
    presetUsthb: "USTHB 3D",
    renderLabel: "RENDER",
    renderSolid: "Solid",
    renderBlueprint: "Blueprint",
    overlaysCv: "CV Overlays",
    cityViewBtn: "City View",
    demoPill: "3-MIN OFFLINE DEMO",
    prevBtn: "Previous",
    nextBtn: "Next",
    finishBtn: "Finish",
    cvToggle: "CV Detections",
    sensorsToggle: "IoT Sensors",
    detectionsHeader: "AI DETECTIONS · BAB EZZOUAR",
    privacyNote: "Law 18-07: faces and license plates blurred before storage.",
    sensorsHeader: "SENSORS & CAMERAS",
    tabTwin: "Twin",
    tabDetections: "CV",
    tabBusiness: "B2B",
    tabMobility: "Mobility",
    tabCitizen: "Citizen",
    tabCity: "City",
    subIncidents: "Incidents",
    subLayers: "Layers",
    subRegistry: "Registry",
  },
  ar: {
    brandName: "توأم المدينة",
    brandSub: "visionUrban · باب الزوار",
    reality: "الواقع",
    split: "مقارنة",
    optimized: "المُحسّن",
    demoBtn: "عرض 3 د",
    resetBtn: "إعادة ضبط",
    isolatedBadge: "باب الزوار · قطعة معزولة",
    fullDistrictBadge: "باب الزوار · 600 × 600 م",
    simRunning: "المحاكاة قيد التشغيل",
    simReady: "جاهز",
    incidentsLabel: "بلاغات",
    orbitHint: "⟳ تدوير · انقر على عنصر 3D",
    estimatedBadge: "تقديري",
    simulatedBadge: "محاكاة",
    impactTitle: "مؤشر الأثر (قبل / بعد)",
    estimationTitle: "تقدير الذكاء الاصطناعي للحي",
    optimizerTitle: "خطة العمل المُرتّبة",
    animateCompare: "تشغيل المقارنة التلقائية",
    travelTime: "زمن التنقل (تقديري)",
    cleanliness: "النظافة (تقديري)",
    co2Label: "انبعاثات CO₂ المقدرة",
    peopleImpacted: "المواطنون المستفيدون",
    planCost: "التكلفة التقديرية",
    districtPop: "سكان الحي",
    vehicleFlow: "تدفق المركبات",
    visitorsLabel: "الزوار",
    showAllBtn: "عرض الكل",
    lightModeHint:
      "الوضع الخفيف: كل مثال معزول في قطعة ثلاثية الأبعاد لضمان سلاسة العرض بدون بطاقة رسوميات قوية.",
    priorityLabel: "الأولوية",
    viewLabel: "المنظور",
    presetPerspective: "منظور",
    presetAerial: "علوي",
    presetStreet: "شارع",
    presetUsthb: "جامعة USTHB",
    renderLabel: "العرض",
    renderSolid: "صلب",
    renderBlueprint: "مخطط",
    overlaysCv: "طبقات الرؤية",
    cityViewBtn: "كامل المدينة",
    demoPill: "عرض تفاعلي 3 دقائق",
    prevBtn: "السابق",
    nextBtn: "التالي",
    finishBtn: "إنهاء",
    cvToggle: "رصد الرؤية",
    sensorsToggle: "حساسات IoT",
    detectionsHeader: "نتائج الرؤية الحاسوبية · باب الزوار",
    privacyNote: "القانون 18-07: تمويه الوجوه ولوحات الترقيم قبل التخزين.",
    sensorsHeader: "الحساسات والكاميرات",
    tabTwin: "التوأم",
    tabDetections: "الرؤية",
    tabBusiness: "الأعمال",
    tabMobility: "التنقل",
    tabCitizen: "المواطن",
    tabCity: "المدينة",
    subIncidents: "الحوادث",
    subLayers: "الطبقات",
    subRegistry: "السجل",
  },
};
