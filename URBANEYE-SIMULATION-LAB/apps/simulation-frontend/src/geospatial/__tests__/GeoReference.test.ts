import { describe, expect, it } from "vitest";
import { createInitialAssets, assetTypeToLayer } from "../../core/AssetRegistry";
import problemsData from "../../data/problems.json";
import { computeOptimalBinPlacements } from "../../madina/BinPlacementEngine";
import { computeEnvironmentalAudit } from "../../madina/EnvironmentAuditEngine";
import type { UrbanProblem } from "../../madina/types";
import { useUrbanStore } from "../../store/useUrbanStore";
import {
  BAB_EZZOUAR_PERIMETER,
  enrichVerifiedProblem,
  latLngToLocal,
  localToLatLng,
  searchTwinCatalog,
  verifyBabEzzouarGps,
} from "../GeoReference";

describe("Brique 1 · Georeferenced 3D Digital Twin", () => {
  it("projects local ENU coordinates cleanly to WGS84 and back", () => {
    const origin = localToLatLng(0, 0);
    expect(origin.lat).toBeCloseTo(BAB_EZZOUAR_PERIMETER.originWgs84.lat, 5);
    expect(origin.lng).toBeCloseTo(BAB_EZZOUAR_PERIMETER.originWgs84.lng, 5);

    const [x, z] = latLngToLocal(36.7231, 3.1869);
    const roundTrip = localToLatLng(x, z);
    expect(roundTrip.lat).toBeCloseTo(36.7231, 4);
    expect(roundTrip.lng).toBeCloseTo(3.1869, 4);
  });

  it("registers buildings, roads, intersections, and equipment with UIDs and geo coords", () => {
    const assets = createInitialAssets();
    const buildings = assets.filter((a) => a.asset_type === "building");
    const intersections = assets.filter((a) => a.asset_type === "intersection");

    expect(buildings).toHaveLength(69);
    expect(intersections).toHaveLength(18);
    expect(assets.every((a) => a.uid.startsWith("DZ-1623-"))).toBe(true);
    expect(assets.every((a) => a.geo.lat > 36.7 && a.geo.lng > 3.1)).toBe(true);

    const unknownFloors = buildings.filter((b) => b.floors === null);
    expect(unknownFloors.length).toBeGreaterThanOrEqual(2);
    expect(assetTypeToLayer("intersection")).toBe("roads");
    expect(assetTypeToLayer("street_light")).toBe("street_lights");
    expect(assetTypeToLayer("waste_bin")).toBe("waste_bins");
    expect(assetTypeToLayer("pedestrian_zone")).toBe("equipment");
  });

  it("enriches verified problems and supports address/zone/ID search", () => {
    const assets = createInitialAssets();
    const verifiedProblems = (problemsData as UrbanProblem[]).map(enrichVerifiedProblem);

    expect(verifiedProblems.every((p) => p.verificationStatus === "verified")).toBe(true);
    expect(verifiedProblems.every((p) => typeof p.lat === "number" && typeof p.lng === "number")).toBe(true);
    expect(
      verifiedProblems.every(
        (p) => (p.evidencePhotos?.length ?? 0) >= 1 && p.aiReport?.validated === true
      )
    ).toBe(true);
    expect(verifiedProblems[0]?.id).toBe("PROB-022");
    expect(verifiedProblems[0]?.type).toBe("overflowing_bin");
    expect(verifiedProblems[0]?.evidencePhotos?.[0]?.url).toBe(
      "/evidence/poubelle_cfpa_terrain.jpg"
    );

    const maiHits = searchTwinCatalog("SEAAL", assets, verifiedProblems);
    expect(maiHits.length).toBeGreaterThan(0);

    const schoolHits = searchTwinCatalog("PROB-009", assets, verifiedProblems);
    expect(schoolHits[0]?.id).toBe("PROB-009");

    const cfpaHits = searchTwinCatalog("CFPA Ben Mahdi", assets, verifiedProblems);
    expect(cfpaHits.some((h) => h.id === "PROB-021")).toBe(true);
    expect(cfpaHits.some((h) => h.id === "BUILD-0043")).toBe(true);

    const landmarkQueries = [
      "Quartier d'Affaires",
      "Centre Commercial",
      "Houari Boumediene",
      "Auditorium Oscar Niemeyer",
      "Bibliothèque Universitaire Centrale",
      "Le Serpent",
      "Château d'Eau & Tour Signalétique",
      "Bâtiment Circulaire",
      "Stade Salah Djebaïli",
      "Faculté de Chimie",
      "Pont Bab Ezzouar",
      "Poste El Mosalaha",
      "Algérie Télécom",
      "Métro Bab Ezzouar",
      "Mosquée Salman El Farissi",
    ];
    for (const q of landmarkQueries) {
      expect(searchTwinCatalog(q, assets, verifiedProblems).length).toBeGreaterThan(0);
    }

    // Verify all georeferenced USTHB 3D campus buildings align with Bab Ezzouar WGS84 coordinates
    const usthbBuildings = assets.filter(
      (a) => a.asset_type === "building" && a.zone.includes("Campus Principal USTHB")
    );
    expect(usthbBuildings).toHaveLength(19);
    for (const b of usthbBuildings) {
      const gpsCheck = verifyBabEzzouarGps(b.geo.lat, b.geo.lng);
      expect(gpsCheck.valid).toBe(true);
      expect(gpsCheck.inCommune).toBe(true);
      const [lx, lz] = latLngToLocal(b.geo.lat, b.geo.lng);
      expect(Math.hypot(lx - b.position[0], lz - b.position[2])).toBeLessThan(0.5);
    }
  });

  it("supports progressive field survey batch updates and new verified problems", () => {
    const initialCount = useUrbanStore.getState().problems.length;
    useUrbanStore.getState().applyFieldSurveyBatch("BATCH-CADASTRE-01");

    const stateAfter = useUrbanStore.getState();
    expect(stateAfter.problems.length).toBe(initialCount + 2);
    expect(stateAfter.appliedBatchIds).toContain("BATCH-CADASTRE-01");

    const b36 = stateAfter.assets.find((a) => a.asset_id === "BUILD-0036");
    expect(b36?.floors).toBe(3);

    useUrbanStore.getState().submitFieldProblem({
      title: "Bordure cassée test",
      type: "broken_sidewalk",
      zone: "Avenue ALN",
      x: 10,
      z: 10,
      fix: "Réfection bordure",
      sourceType: "Relevé terrain géolocalisé",
      verifiedBy: "Test APC",
    });

    const finalState = useUrbanStore.getState();
    expect(finalState.problems.length).toBe(initialCount + 3);
    expect(finalState.problems[0].verificationStatus).toBe("verified");
  });

  it("validates GPS positions in Bab Ezzouar and rejects non-Bab Ezzouar positions via AI", () => {
    const insideCenter = verifyBabEzzouarGps(36.7222, 3.1856);
    expect(insideCenter.valid).toBe(true);
    expect(insideCenter.inCommune).toBe(true);
    expect(insideCenter.in3dSector).toBe(true);

    const insideUsthb = verifyBabEzzouarGps(36.712, 3.1815);
    expect(insideUsthb.valid).toBe(true);
    expect(insideUsthb.inCommune).toBe(true);

    const cfpaGps = verifyBabEzzouarGps(36.71846262877101, 3.1902362190940736);
    expect(cfpaGps.valid).toBe(true);
    expect(cfpaGps.inCommune).toBe(true);
    expect(cfpaGps.in3dSector).toBe(true);

    const newLandmarksGps: [number, number][] = [
      [36.71359961127886, 3.1993044235338206],
      [36.712556379459244, 3.1959930097368012],
      [36.71320399103906, 3.1792810161873644],
      [36.72437895478459, 3.184398206498403],
      [36.72142208762276, 3.1994150575283604],
      [36.72108464534812, 3.199845397882856],
      [36.71287559267955, 3.195624679073392],
      [36.720002194313714, 3.198404925886231],
    ];
    for (const [lat, lng] of newLandmarksGps) {
      const check = verifyBabEzzouarGps(lat, lng);
      expect(check.valid).toBe(true);
      expect(check.inCommune).toBe(true);
    }

    const outsideAlger = verifyBabEzzouarGps(36.7689, 3.0588);
    expect(outsideAlger.valid).toBe(false);
    expect(outsideAlger.inCommune).toBe(false);
    expect(outsideAlger.message.toLowerCase()).toContain("refusé par ai");
    expect(outsideAlger.message.toLowerCase()).toContain("non bab ezzouar");

    // Store direct GPS navigation test
    const okRes = useUrbanStore.getState().goToGpsDirect(36.7225, 3.1862, "Test Centre");
    expect(okRes.valid).toBe(true);
    expect(useUrbanStore.getState().activeGpsTarget?.lat).toBeCloseTo(36.7225, 4);

    const badRes = useUrbanStore.getState().goToGpsDirect(36.713, 3.2245, "Dar El Beïda");
    expect(badRes.valid).toBe(false);
    expect(useUrbanStore.getState().gpsVerificationStatus?.valid).toBe(false);
    expect(useUrbanStore.getState().gpsVerificationStatus?.message.toLowerCase()).toContain(
      "non bab ezzouar"
    );
  });

  it("computes AI optimal bin placements and executes Brique 2 citizen-to-admin supervision", () => {
    const assets = createInitialAssets();
    const bins = computeOptimalBinPlacements(assets);
    expect(bins.length).toBeGreaterThanOrEqual(6);
    expect(bins.every((b) => b.minDistToSensitiveM >= 15 && b.recommendedBins >= 2)).toBe(true);

    const beforeReports = useUrbanStore.getState().citizenReports.length;
    useUrbanStore.getState().addCitizenReport({
      title: "Dépôt test Brique 2",
      detectedType: "litter",
      zone: "Rue Centrale Cité 8 Mai",
      coordinates: [20, 55],
      anonymized: true,
      hasPhoto: true,
      aiConfidence: 0.92,
      aiVerificationNote: "Photo vérifiée 92%",
    });
    const afterAdd = useUrbanStore.getState().citizenReports;
    expect(afterAdd.length).toBe(beforeReports + 1);
    const createdId = afterAdd[0].id;
    expect(afterAdd[0].status).toBe("En vérification");

    useUrbanStore.getState().validateCitizenReport(createdId, "Régie Propreté Netcom");
    const validated = useUrbanStore
      .getState()
      .citizenReports.find((r) => r.id === createdId);
    expect(validated?.status).toBe("Affecté");
    expect(validated?.humanValidated).toBe(true);

    useUrbanStore.getState().advanceCitizenReport(createdId);
    expect(
      useUrbanStore.getState().citizenReports.find((r) => r.id === createdId)?.status
    ).toBe("Intervention planifiée");

    useUrbanStore.getState().advanceCitizenReport(createdId);
    expect(
      useUrbanStore.getState().citizenReports.find((r) => r.id === createdId)?.status
    ).toBe("En cours");

    useUrbanStore.getState().advanceCitizenReport(createdId, "Photo après réparation validée");
    expect(
      useUrbanStore.getState().citizenReports.find((r) => r.id === createdId)?.status
    ).toBe("Résolu");

    const prevConfirm =
      useUrbanStore.getState().citizenReports.find((r) => r.id === createdId)
        ?.followersCount ?? 1;
    useUrbanStore.getState().confirmCitizenReport(createdId);
    expect(
      useUrbanStore.getState().citizenReports.find((r) => r.id === createdId)
        ?.followersCount
    ).toBe(prevConfirm + 1);
    expect(useUrbanStore.getState().notifications.length).toBeGreaterThan(3);
  });

  it("computes P1 environmental audit separating verified hotspots and simulated stations", () => {
    const state = useUrbanStore.getState();
    const audit = computeEnvironmentalAudit(
      state.problems,
      state.sensors,
      state.assets
    );
    expect(audit.verifiedHotspotsCount).toBeGreaterThan(0);
    expect(audit.simulatedStationsCount).toBeGreaterThan(0);
    expect(
      audit.hotspots.some((h) => h.dataOrigin === "verified_field")
    ).toBe(true);
    expect(
      audit.hotspots.some((h) => h.dataOrigin === "simulated_sensor")
    ).toBe(true);
  });
});
