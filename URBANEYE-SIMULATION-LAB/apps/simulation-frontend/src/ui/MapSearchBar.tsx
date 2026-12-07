import { useMemo, useState } from "react";
import { MapPin, Search, X } from "lucide-react";
import { formatLatLng, searchTwinCatalog } from "../geospatial/GeoReference";
import { useUrbanStore } from "../store/useUrbanStore";

export function MapSearchBar() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const assets = useUrbanStore((state) => state.assets);
  const problems = useUrbanStore((state) => state.problems);
  const selectAsset = useUrbanStore((state) => state.selectAsset);
  const selectProblem = useUrbanStore((state) => state.selectProblem);
  const focusCameraOn = useUrbanStore((state) => state.focusCameraOn);

  const results = useMemo(
    () => searchTwinCatalog(query, assets, problems),
    [query, assets, problems]
  );

  const handleSelect = (item: (typeof results)[number]) => {
    if (item.kind === "problem") {
      selectProblem(item.id, true);
    } else {
      selectAsset(item.id);
      const matched = assets.find((a) => a.asset_id === item.id);
      const maxSpan = matched
        ? Math.max(matched.dimensions[0], matched.dimensions[2])
        : 44;
      const dist = Math.min(180, Math.max(44, Math.round(maxSpan * 0.95)));
      focusCameraOn(item.position, [dist, Math.round(dist * 0.72), dist]);
    }
    setQuery(item.title);
    setOpen(false);
  };

  return (
    <div className="map-search-wrap">
      <div className="map-search-box">
        <Search size={13} className="map-search-icon" />
        <input
          type="text"
          className="map-search-input"
          placeholder="Rechercher adresse, rue, zone, ID, coord. GPS..."
          aria-label="Rechercher sur la carte 3D"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
        />
        {query && (
          <button
            type="button"
            className="map-search-clear"
            aria-label="Effacer la recherche"
            onClick={() => {
              setQuery("");
              setOpen(false);
            }}
          >
            <X size={12} />
          </button>
        )}
      </div>

      {open && query.trim().length > 0 && (
        <div className="map-search-dropdown" role="listbox">
          {results.length === 0 ? (
            <div className="map-search-empty">
              Aucun objet géoréférencé trouvé pour « {query} ».
            </div>
          ) : (
            results.map((item) => (
              <button
                key={`${item.kind}-${item.id}`}
                type="button"
                className="map-search-item"
                onClick={() => handleSelect(item)}
              >
                <MapPin size={12} className="map-search-pin" />
                <div className="map-search-main">
                  <strong>{item.title}</strong>
                  <span>
                    {item.subtitle} · {item.zone}
                  </span>
                  <span className="map-search-coords">
                    {item.uid} · {formatLatLng(item.geo.lat, item.geo.lng)}
                  </span>
                </div>
                <span className="map-search-badge">{item.badge}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
