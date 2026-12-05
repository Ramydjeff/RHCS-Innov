import type { Asset } from "../entities/Asset";
import type { Incident } from "../entities/Incident";
import type { Mission } from "../entities/Mission";

export interface MonitoringSummary {
  totalAssets: number;
  operationalCount: number;
  warningCount: number;
  criticalCount: number;
  openIncidentsCount: number;
  activeMissionsCount: number;
}

export const MonitoringSystem = {
  getSummary(
    assets: Asset[],
    incidents: Incident[],
    missions: Mission[]
  ): MonitoringSummary {
    return {
      totalAssets: assets.length,
      operationalCount: assets.filter((a) => a.status === "operational").length,
      warningCount: assets.filter((a) => a.status === "warning").length,
      criticalCount: assets.filter((a) => a.status === "critical").length,
      openIncidentsCount: incidents.filter((i) => i.stage !== "resolution")
        .length,
      activeMissionsCount: missions.filter((m) => m.status !== "completed")
        .length,
    };
  },

  getAssetsInCameraZone(assets: Asset[], camera: Asset): Asset[] {
    const radius = camera.observed_radius_m ?? 45;
    const [cx, , cz] = camera.position;
    return assets.filter((a) => {
      if (a.asset_id === camera.asset_id) return false;
      const dx = a.position[0] - cx;
      const dz = a.position[2] - cz;
      return Math.sqrt(dx * dx + dz * dz) <= radius;
    });
  },
};
