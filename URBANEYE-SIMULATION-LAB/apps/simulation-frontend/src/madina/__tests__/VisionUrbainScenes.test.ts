import { describe, expect, it } from "vitest";
import problemsData from "../../data/problems.json";
import { buildings } from "../../scene/data/buildings";
import { useUrbanStore } from "../../store/useUrbanStore";
import type { UrbanProblem } from "../types";
import { VISION_URBAIN_MINI_PROJECTS } from "../visionUrbainScenes";

describe("VisionUrbain 8 Interactive 3D Mini-Projects (5 Urban + 3 IoT)", () => {
  const problems = problemsData as UrbanProblem[];
  const problemIds = new Set(problems.map((p) => p.id));
  const buildingIds = new Set(buildings.map((b) => b.id));

  it("defines 5 urban scenes and 3 IoT smart-building/retail scenes linked to real Bab Ezzouar assets", () => {
    const urban = VISION_URBAIN_MINI_PROJECTS.filter((s) => s.category === "urban");
    const iot = VISION_URBAIN_MINI_PROJECTS.filter((s) => s.category === "iot");

    expect(urban).toHaveLength(5);
    expect(iot).toHaveLength(3);
    expect(VISION_URBAIN_MINI_PROJECTS).toHaveLength(8);

    for (const scene of VISION_URBAIN_MINI_PROJECTS) {
      expect(problemIds.has(scene.problemId)).toBe(true);
      expect(scene.withoutBullets.length).toBeGreaterThanOrEqual(3);
      expect(scene.withBullets.length).toBeGreaterThanOrEqual(3);
    }

    for (const scene of iot) {
      expect(scene.iotDetails).toBeDefined();
      expect(buildingIds.has(scene.iotDetails!.buildingId)).toBe(true);
      expect(scene.iotDetails!.floor.length).toBeGreaterThan(0);
      expect(scene.iotDetails!.unitNumber.length).toBeGreaterThan(0);
      expect(scene.iotDetails!.aiDispatches.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("switches 3D map camera, problem/building selection, and dispatches IoT AI alerts", () => {
    const store = useUrbanStore.getState();
    store.setVisionUrbainOpen(true);
    expect(useUrbanStore.getState().visionUrbainOpen).toBe(true);

    store.selectMiniProject("ex1", { mode: "split", closeDrawer: true });
    const afterSelect = useUrbanStore.getState();
    expect(afterSelect.visionUrbainOpen).toBe(false);
    expect(afterSelect.activeMiniProjectId).toBe("ex1");
    expect(afterSelect.selectedProblemId).toBe("PROB-009");
    expect(afterSelect.sceneCompareMode).toBe("split");
    expect(afterSelect.demoCameraTarget?.target).toEqual([36, 1.5, 55]);

    store.selectMiniProject("iot1", { mode: "optimized" });
    const afterIot = useUrbanStore.getState();
    expect(afterIot.activeMiniProjectId).toBe("iot1");
    expect(afterIot.selectedAssetId).toBe("BUILD-0023");
    expect(afterIot.sceneCompareMode).toBe("optimized");

    const beforeNotifs = afterIot.notifications.length;
    store.triggerIotAiAlert("iot1");
    const afterAlert = useUrbanStore.getState();
    expect(afterAlert.iotAlertDispatched["iot1"]).toBe(true);
    expect(afterAlert.notifications.length).toBeGreaterThanOrEqual(beforeNotifs);
    expect(afterAlert.notifications[0].message).toContain("4ᵉ Étage");
    expect(afterAlert.notifications[0].message).toContain("Appt N° 14");

    store.setAiPageOpen(true);
    expect(useUrbanStore.getState().aiPageOpen).toBe(true);
    store.setAiPageOpen(false);
    expect(useUrbanStore.getState().aiPageOpen).toBe(false);

    store.selectMiniProject(null);
    const afterReset = useUrbanStore.getState();
    expect(afterReset.activeMiniProjectId).toBeNull();
    expect(afterReset.selectedProblemId).toBeNull();
    expect(afterReset.selectedAssetId).toBeNull();
    expect(afterReset.demoCameraTarget).toBeNull();
  });
});
