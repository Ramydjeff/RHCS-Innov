import type { CityLayerKey } from "../assets/asset.types";
import { assetTypeToLayer } from "../core/AssetRegistry";
import { formatLatLng } from "../geospatial/GeoReference";
import { useUrbanStore } from "../store/useUrbanStore";

const FILTER_OPTIONS: { value: CityLayerKey | "all"; label: string }[] = [
  { value: "all", label: "Tous les objets géoréférencés" },
  { value: "buildings", label: "Bâtiments (emprises & étages)" },
  { value: "roads", label: "Voirie (rues & intersections)" },
  { value: "street_lights", label: "Éclairage public" },
  { value: "waste_bins", label: "Propreté (points collecte)" },
  { value: "equipment", label: "Équipements & espaces publics" },
];

export function AssetListPanel() {
  const assets = useUrbanStore((state) => state.assets);
  const selectedAssetId = useUrbanStore((state) => state.selectedAssetId);
  const selectAsset = useUrbanStore((state) => state.selectAsset);
  const goToGpsDirect = useUrbanStore((state) => state.goToGpsDirect);
  const filterType = useUrbanStore((state) => state.filterType);
  const setFilterType = useUrbanStore((state) => state.setFilterType);

  const filteredAssets =
    filterType === "all"
      ? assets
      : assets.filter((a) => assetTypeToLayer(a.asset_type) === filterType);

  return (
    <div className="tab-pane">
      <select
        className="filter-select"
        aria-label="Filtrer par calque"
        value={filterType}
        onChange={(e) => setFilterType(e.target.value as CityLayerKey | "all")}
      >
        {FILTER_OPTIONS.map((opt) => {
          const count =
            opt.value === "all"
              ? assets.length
              : assets.filter((a) => assetTypeToLayer(a.asset_type) === opt.value)
                  .length;
          return (
            <option key={opt.value} value={opt.value}>
              {opt.label} ({count})
            </option>
          );
        })}
      </select>

      <div className="asset-list">
        {filteredAssets.map((asset) => (
          <button
            key={asset.asset_id}
            type="button"
            className={`asset-row ${
              selectedAssetId === asset.asset_id ? "selected" : ""
            }`}
            onClick={() => {
              selectAsset(asset.asset_id);
              goToGpsDirect(asset.geo.lat, asset.geo.lng, asset.name);
            }}
          >
            <div className="asset-row-main">
              <span className="asset-row-id">
                {asset.uid} · {formatLatLng(asset.geo.lat, asset.geo.lng)}
              </span>
              <span className="asset-row-name">{asset.name}</span>
            </div>
            <span className={`status-dot-mini status-${asset.status}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
