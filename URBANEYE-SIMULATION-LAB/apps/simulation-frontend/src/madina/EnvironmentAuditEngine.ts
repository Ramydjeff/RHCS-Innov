import { localToLatLng } from "../geospatial/GeoReference";
import type { Asset } from "../entities/Asset";
import type { SimulatedSensor, UrbanProblem } from "./types";

export interface EnvironmentalHotspot {
  id: string;
  title: string;
  zone: string;
  kind: "waste_accumulation" | "air_quality" | "noise_peak" | "green_deficit";
  severityScore: number; // 0..100
  position: [number, number, number];
  lat: number;
  lng: number;
  dataOrigin: "verified_field" | "simulated_sensor";
  metricLabel: string;
  recommendation: string;
}

export interface EnvironmentalAuditSummary {
  overallScore: number; // 0..100 (higher = healthier environment)
  wastePressureIndex: number; // 0..100
  vegetationCoveragePct: number;
  verifiedHotspotsCount: number;
  simulatedStationsCount: number;
  hotspots: EnvironmentalHotspot[];
}

export function computeEnvironmentalAudit(
  problems: UrbanProblem[],
  sensors: SimulatedSensor[],
  assets: Asset[]
): EnvironmentalAuditSummary {
  const openProblems = problems.filter((p) => !p.resolved);
  const wasteProblems = openProblems.filter(
    (p) =>
      p.type === "overflowing_bin" ||
      p.type === "badly_placed_bin" ||
      p.type === "litter"
  );
  const greenDeficitProblems = openProblems.filter(
    (p) => p.type === "missing_green_buffer"
  );

  const greenAssets = assets.filter(
    (a) => a.asset_type === "green_space" || a.asset_type === "tree"
  );
  const totalBuildings = Math.max(
    1,
    assets.filter((a) => a.asset_type === "building").length
  );
  const vegetationCoveragePct = Math.min(
    45,
    Math.round((greenAssets.length / (totalBuildings * 1.4)) * 100)
  );

  const hotspots: EnvironmentalHotspot[] = [];

  for (const prob of wasteProblems.slice(0, 6)) {
    const geo =
      prob.lat !== undefined && prob.lng !== undefined
        ? { lat: prob.lat, lng: prob.lng }
        : localToLatLng(prob.position[0], prob.position[2]);
    hotspots.push({
      id: `ENV-${prob.id}`,
      title: `Point chaud salubrité · ${prob.title}`,
      zone: prob.zone,
      kind: "waste_accumulation",
      severityScore: Math.round(prob.severity * 100),
      position: prob.position,
      lat: geo.lat,
      lng: geo.lng,
      dataOrigin: "verified_field",
      metricLabel: `Constat vérifié · Sévérité ${Math.round(prob.severity * 100)}/100`,
      recommendation: prob.fix,
    });
  }

  for (const prob of greenDeficitProblems.slice(0, 3)) {
    const geo =
      prob.lat !== undefined && prob.lng !== undefined
        ? { lat: prob.lat, lng: prob.lng }
        : localToLatLng(prob.position[0], prob.position[2]);
    hotspots.push({
      id: `ENV-${prob.id}`,
      title: `Déficit couvert végétal · ${prob.zone}`,
      zone: prob.zone,
      kind: "green_deficit",
      severityScore: Math.round(prob.severity * 88),
      position: prob.position,
      lat: geo.lat,
      lng: geo.lng,
      dataOrigin: "verified_field",
      metricLabel: "Îlot minéral vérifié sur carte",
      recommendation: prob.fix,
    });
  }

  const envSensors = sensors.filter(
    (s) => s.type === "air_quality" || s.type === "noise" || s.type === "bin_fill"
  );
  for (const sens of envSensors) {
    const geo = localToLatLng(sens.position[0], sens.position[2]);
    hotspots.push({
      id: `ENV-${sens.id}`,
      title: sens.name,
      zone: "Station IoT Bab Ezzouar (Démo)",
      kind:
        sens.type === "air_quality"
          ? "air_quality"
          : sens.type === "noise"
            ? "noise_peak"
            : "waste_accumulation",
      severityScore:
        sens.status === "critical" ? 90 : sens.status === "warning" ? 68 : 42,
      position: sens.position,
      lat: geo.lat,
      lng: geo.lng,
      dataOrigin: "simulated_sensor",
      metricLabel: `${sens.valueLabel} [SIMULÉ]`,
      recommendation:
        "Lecture de démonstration — connecter un capteur LoRaWAN/MQTT réel en Phase P2.",
    });
  }

  hotspots.sort((a, b) => b.severityScore - a.severityScore);

  const wastePressureIndex = Math.min(
    100,
    Math.round((wasteProblems.length / Math.max(1, openProblems.length)) * 140)
  );
  const overallScore = Math.max(
    28,
    Math.min(
      94,
      Math.round(82 - wastePressureIndex * 0.35 + vegetationCoveragePct * 0.45)
    )
  );

  return {
    overallScore,
    wastePressureIndex,
    vegetationCoveragePct,
    verifiedHotspotsCount: wasteProblems.length + greenDeficitProblems.length,
    simulatedStationsCount: envSensors.length,
    hotspots,
  };
}
