import type { AssetStatus } from "../assets/asset.types";
import type { Asset } from "../entities/Asset";
import type { Incident } from "../entities/Incident";

export const AssetSystem = {
  countOpenIncidents(incidents: Incident[], assetId: string): number {
    return incidents.filter(
      (inc) => inc.asset_id === assetId && inc.stage !== "resolution"
    ).length;
  },

  computeStatusFromIncidents(
    incidents: Incident[],
    assetId: string,
    fallback: AssetStatus = "operational"
  ): AssetStatus {
    const open = incidents.filter(
      (inc) => inc.asset_id === assetId && inc.stage !== "resolution"
    );
    if (open.some((i) => i.severity === "critical")) return "critical";
    if (open.some((i) => i.severity === "warning")) return "warning";
    return open.length === 0 ? "operational" : fallback;
  },

  telemetryForStatus(asset: Asset, status: AssetStatus): Asset["telemetry"] {
    if (asset.asset_type === "street_light") {
      const pct = status === "critical" ? 0 : status === "warning" ? 42 : 98;
      return { metricLabel: "Energy", metricValue: `${pct}%`, energyPct: pct };
    }
    if (asset.asset_type === "waste_bin") {
      const pct = status === "critical" ? 96 : status === "warning" ? 78 : 22;
      return { metricLabel: "Fill level", metricValue: `${pct}%` };
    }
    if (asset.asset_type === "building") {
      const val =
        status === "critical" ? "94%" : status === "warning" ? "82%" : "56%";
      return { metricLabel: "Grid load", metricValue: val };
    }
    if (asset.asset_type === "road_segment") {
      return {
        metricLabel: "Surface state",
        metricValue:
          status === "critical"
            ? "Blocked"
            : status === "warning"
              ? "Degraded"
              : "Nominal",
      };
    }
    return {
      metricLabel: asset.telemetry.metricLabel,
      metricValue: status === "operational" ? "Nominal" : "Alert",
    };
  },
};
