import type { AssetStatus } from "../assets/asset.types";
import type { Asset, AssetHistoryEntry } from "../entities/Asset";

export const AssetManager = {
  getById(assets: Asset[], assetId: string | null): Asset | null {
    if (!assetId) return null;
    return assets.find((a) => a.asset_id === assetId) ?? null;
  },

  withStatus(
    assets: Asset[],
    assetId: string,
    status: AssetStatus,
    telemetryPatch?: Partial<Asset["telemetry"]>
  ): Asset[] {
    return assets.map((asset) => {
      if (asset.asset_id !== assetId) return asset;
      return {
        ...asset,
        status,
        telemetry: telemetryPatch
          ? { ...asset.telemetry, ...telemetryPatch }
          : asset.telemetry,
      };
    });
  },

  appendHistory(
    assets: Asset[],
    assetId: string,
    entry: Omit<AssetHistoryEntry, "id">
  ): Asset[] {
    return assets.map((asset) => {
      if (asset.asset_id !== assetId) return asset;
      const newEntry: AssetHistoryEntry = {
        ...entry,
        id: `HIS-${assetId}-${asset.history.length + 1}`,
      };
      return {
        ...asset,
        last_inspection: entry.date,
        history: [newEntry, ...asset.history],
      };
    });
  },
};
