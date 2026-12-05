import type { MobilityKPIs } from "../mobility/analytics/MobilityAnalytics";

export interface TelemetrySample {
  simTimeS: number;
  congestionIndex: number;
  avgQueueLength: number;
  parkingOccupancyPct: number;
  conflictEvents: number;
}

export interface UrbanPrediction {
  id: string;
  indicator: string;
  horizonMinutes: number;
  currentValue: number;
  predictedValue: number;
  trend: "rising" | "stable" | "falling";
  confidence: "low" | "moderate" | "high";
  supportingObservations: string;
}

/**
 * Lightweight deterministic trend & moving-average forecaster.
 * Reports uncertainty honestly without fabricated ML accuracy percentages.
 */
export function forecastUrbanConditions(
  history: TelemetrySample[],
  latestKpis: MobilityKPIs
): UrbanPrediction[] {
  const window = history.slice(-12);
  if (window.length < 3) {
    return [
      {
        id: "PRED-INIT-01",
        indicator: "Indice de congestion",
        horizonMinutes: 5,
        currentValue: latestKpis.congestionIndex,
        predictedValue: latestKpis.congestionIndex,
        trend: "stable",
        confidence: "low",
        supportingObservations: "Fenêtre d'observation initiale (< 3 échantillons).",
      },
    ];
  }

  const first = window[0];
  const last = window[window.length - 1];
  const span = Math.max(1, window.length - 1);

  const avgCong =
    window.reduce((s, item) => s + item.congestionIndex, 0) / window.length;
  const congSlope = (last.congestionIndex - first.congestionIndex) / span;
  const predCong = Number(
    Math.max(1.0, avgCong * 0.4 + last.congestionIndex * 0.6 + congSlope * 4).toFixed(2)
  );

  const parkSlope = (last.parkingOccupancyPct - first.parkingOccupancyPct) / span;
  const predPark = Number(
    Math.min(100, Math.max(0, last.parkingOccupancyPct + parkSlope * 4)).toFixed(1)
  );

  const queueSlope = (last.avgQueueLength - first.avgQueueLength) / span;
  const predQueue = Number(
    Math.max(0, last.avgQueueLength + queueSlope * 4).toFixed(1)
  );

  return [
    {
      id: "PRED-CONG-01",
      indicator: "Indice de congestion",
      horizonMinutes: 5,
      currentValue: latestKpis.congestionIndex,
      predictedValue: predCong,
      trend:
        congSlope > 0.02 ? "rising" : congSlope < -0.02 ? "falling" : "stable",
      confidence: window.length >= 8 ? "moderate" : "low",
      supportingObservations: `Moyenne mobile (${window.length} relevés) · pente ${congSlope >= 0 ? "+" : ""}${congSlope.toFixed(3)}/pas`,
    },
    {
      id: "PRED-PARK-01",
      indicator: "Occupation stationnement (%)",
      horizonMinutes: 5,
      currentValue: latestKpis.parkingOccupancyPct,
      predictedValue: predPark,
      trend:
        parkSlope > 0.4 ? "rising" : parkSlope < -0.4 ? "falling" : "stable",
      confidence: window.length >= 8 ? "moderate" : "low",
      supportingObservations: `Tendance occupation globale (${latestKpis.illegalParkingCount} illégaux actifs)`,
    },
    {
      id: "PRED-QUEUE-01",
      indicator: "Longueur moyenne de file",
      horizonMinutes: 5,
      currentValue: latestKpis.avgQueueLength,
      predictedValue: predQueue,
      trend:
        queueSlope > 0.15 ? "rising" : queueSlope < -0.15 ? "falling" : "stable",
      confidence: window.length >= 8 ? "moderate" : "low",
      supportingObservations: `Basé sur les capteurs des 6 carrefours signalisés`,
    },
  ];
}
