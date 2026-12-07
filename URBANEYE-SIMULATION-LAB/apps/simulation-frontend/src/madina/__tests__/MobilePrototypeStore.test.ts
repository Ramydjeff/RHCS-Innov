import { beforeEach, describe, expect, it } from "vitest";
import {
  findDuplicateMobileReports,
  getMobilePriority,
  getMobileUserBadges,
  getMobileUserLevel,
  isPendingVerification,
  useMobilePrototypeStore,
} from "../mobilePrototypeStore";
import { useUrbanStore } from "../../store/useUrbanStore";

describe("Madina Twin Mobile App Prototype v2 (Arabic RTL & Zero Emoji)", () => {
  beforeEach(() => {
    useMobilePrototypeStore.getState().resetPrototype();
  });

  it("handles citizen login, one-time onboarding, voting (+2 pts), level & Arabic badges", () => {
    const store = useMobilePrototypeStore;

    store.getState().login("أحمد");
    expect(store.getState().me).toBe("أحمد");
    expect(store.getState().onb).toBe(true);
    expect(store.getState().users["أحمد"]).toBe(0);

    store.getState().finishOnboarding();
    expect(store.getState().onb).toBe(false);

    // Second login skips onboarding
    store.getState().logout();
    store.getState().login("أحمد");
    expect(store.getState().onb).toBe(false);

    // Vote "أنا أيضاً" on seeded Bab Ezzouar report (#1 -> twinReportId MT-2026-0148)
    const twinBefore = useUrbanStore
      .getState()
      .citizenReports.find((r) => r.id === "MT-2026-0148")?.followersCount;
    store.getState().vote(1);

    const rep1 = store.getState().reports.find((r) => r.id === 1)!;
    expect(rep1.voters).toContain("أحمد");
    expect(rep1.n).toBe(22);
    expect(rep1.score).toBe(78);
    expect(store.getState().users["أحمد"]).toBe(2);

    const twinAfter = useUrbanStore
      .getState()
      .citizenReports.find((r) => r.id === "MT-2026-0148")?.followersCount;
    expect(twinAfter).toBe((twinBefore ?? 14) + 1);

    // Double vote blocked
    store.getState().vote(1);
    expect(store.getState().users["أحمد"]).toBe(2);

    // Arabic Levels & Badges
    expect(getMobileUserLevel(28).title).toBe("");
    expect(getMobileUserLevel(64).title).toBe("مواطن نشط");
    expect(getMobileUserLevel(150).title).toBe("سفير الحي");

    const badges = getMobileUserBadges(store.getState().reports, "سارة", 64);
    expect(badges.find((b) => b.label === "أول بلاغ")?.earned).toBe(true);
    expect(badges.find((b) => b.label === "مواطن نشط (50 نقطة)")?.earned).toBe(
      true
    );
  });

  it("detects near-duplicate reports within 50m and syncs Bab Ezzouar reports to 3D Twin", () => {
    const store = useMobilePrototypeStore;
    store.getState().login("ياسين");
    store.getState().finishOnboarding();
    store.getState().setTab("new");

    // Pick valid Bab Ezzouar point near seeded المدرسة report #1
    store.getState().setGpsFromMapPick(36.71955, 3.18865, 40, 50);
    store.getState().updateDraft({
      photo: "data:image/jpeg;base64,test",
      size: 7001,
      cat: "المدرسة",
    });

    const dups = findDuplicateMobileReports(
      store.getState().reports,
      "المدرسة",
      store.getState().gps,
      false
    );
    expect(dups.map((d) => d.id)).toContain(1);

    // Bypass duplicate and submit الطرق near Cité 8 Mai
    store.getState().updateDraft({ cat: "الطرق", other: true });
    const countBefore = useUrbanStore.getState().citizenReports.length;
    const probCountBefore = useUrbanStore.getState().problems.length;

    store.getState().submitReport("حفرة عميقة أمام المحطة");
    expect(store.getState().step).toBe(4);
    expect(store.getState().users["ياسين"]).toBe(10);

    const created =
      store.getState().reports[store.getState().reports.length - 1];
    expect(created.cat).toBe("الطرق");
    expect(created.twinReportId).toBeDefined();
    expect(useUrbanStore.getState().citizenReports.length).toBe(
      countBefore + 1
    );

    // Employee validates/corrects AI and marks "تم الحل" -> awards +20 pts and anchors 3D Twin problem
    store.getState().setMode("m");
    store.getState().fixReport(created.id, "الطرق", "عاجل");
    const afterFix = store.getState().reports.find((r) => r.id === created.id)!;
    expect(afterFix.checked).toBe(true);
    expect(getMobilePriority(afterFix.score).label).toBe("عاجل");
    expect(useUrbanStore.getState().problems.length).toBe(probCountBefore + 1);

    store.getState().setReportStatus(created.id, "تم الحل");
    expect(store.getState().users["ياسين"]).toBe(30); // +10 submit + 20 resolved
    expect(
      store
        .getState()
        .alerts.some((a) => a.to.includes("ياسين") && a.t === "تم حل المشكلة")
    ).toBe(true);

    const linkedTwin = useUrbanStore
      .getState()
      .citizenReports.find((r) => r.id === created.twinReportId);
    expect(linkedTwin?.status).toBe("Résolu");
  });

  it("supports employee queue prioritization, manual AI accept, dev flagging, and modal toggle", () => {
    const store = useMobilePrototypeStore;
    const reports = store.getState().reports;

    expect(isPendingVerification(reports.find((r) => r.id === 1)!)).toBe(false);
    expect(isPendingVerification(reports.find((r) => r.id === 2)!)).toBe(true);
    expect(isPendingVerification(reports.find((r) => r.id === 4)!)).toBe(true);

    store.getState().acceptReport(4);
    const acc4 = store.getState().reports.find((r) => r.id === 4)!;
    expect(acc4.status).toBe("قيد الانتظار");
    expect(acc4.manual).toBe(true);
    expect(acc4.checked).toBe(true);

    store.getState().flagDevError(2);
    expect(store.getState().devReports.some((d) => d.id === 2)).toBe(true);

    useUrbanStore.getState().setMobileAppOpen(true);
    expect(useUrbanStore.getState().mobileAppOpen).toBe(true);
    useUrbanStore.getState().setMobileAppOpen(false);
    expect(useUrbanStore.getState().mobileAppOpen).toBe(false);
  });

  it("synchronizes Platform citizenReports <-> Mobile App bidirectionally and opens AI Lab handoff", () => {
    const store = useMobilePrototypeStore;
    const urban = useUrbanStore;

    // Default dock layout puts smartphone live side-by-side over 3D scene
    expect(urban.getState().mobileDockLayout).toBe("docked");
    urban.getState().setMapsDirectOpen(true);
    urban.getState().setMobileAppOpen(true);
    expect(urban.getState().mapsDirectOpen).toBe(false);

    // Platform -> Mobile import pulls MT-2026-0149 & MT-2026-0150 in Arabic
    store.getState().syncFromPlatformReports(urban.getState().citizenReports);
    const syncedCfpa = store
      .getState()
      .reports.find((r) => r.twinReportId === "MT-2026-0149");
    expect(syncedCfpa).toBeDefined();
    expect(syncedCfpa?.cat).toBe("النفايات");
    expect(syncedCfpa?.photo).toBe("/evidence/poubelle_cfpa_terrain.jpg");

    // Admin confirmation/resolution on Platform propagates back to Mobile report
    urban.getState().confirmCitizenReport("MT-2026-0149");
    store.getState().syncFromPlatformReports(urban.getState().citizenReports);
    const updatedCfpa = store
      .getState()
      .reports.find((r) => r.twinReportId === "MT-2026-0149");
    expect(updatedCfpa?.n).toBeGreaterThanOrEqual(10);

    urban.getState().resolveCitizenReport("MT-2026-0149", "Clôturé APC");
    store.getState().syncFromPlatformReports(urban.getState().citizenReports);
    expect(
      store
        .getState()
        .reports.find((r) => r.twinReportId === "MT-2026-0149")?.status
    ).toBe("تم الحل");

    // Mobile -> Page IA handoff sets aiFocusedReportId and opens AI modal
    store.getState().openReportInAiLab(2);
    expect(urban.getState().aiPageOpen).toBe(true);
    expect(urban.getState().aiFocusedReportId).toBeDefined();
    urban.getState().setAiPageOpen(false);
    urban.getState().setMobileAppOpen(false);
  });

  it("guarantees every sent Mobile demand is received by Platform AI even from desktop fallback GPS and opens Admin", () => {
    const store = useMobilePrototypeStore;
    const urban = useUrbanStore;

    store.getState().login("سليم");
    store.getState().finishOnboarding();
    store.getState().setTab("new");
    // Simulate desktop browser IP geolocation outside Bab Ezzouar polygon
    store.getState().setGpsFromBrowser(36.752, 3.05);
    store.getState().updateDraft({
      photo: "/evidence/real_pothole_terrain.jpg",
      size: 7001,
      cat: "الطرق",
      desc: "حفرة عميقة أمام المحطة",
    });

    const countBefore = urban.getState().citizenReports.length;
    store.getState().submitReport();
    expect(urban.getState().citizenReports.length).toBe(countBefore + 1);

    const lastId = store.getState().lastSubmittedReportId;
    expect(lastId).not.toBeNull();
    const submitted = store.getState().reports.find((r) => r.id === lastId);
    expect(submitted?.twinReportId).toBeDefined();
    expect(submitted?.desc).toBe("حفرة عميقة أمام المحطة");

    // Open directly in Admin panel
    store.getState().openReportInAdmin(lastId!);
    expect(urban.getState().activeTab).toBe("citizen");
    expect(urban.getState().citizenSubTab).toBe("admin");
  });
});
