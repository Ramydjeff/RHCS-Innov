import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  LocateFixed,
  MapPin,
  Minus,
  Navigation,
  Plus,
} from "lucide-react";
import {
  BAB_EZZOUAR_COMMUNE_POLYGON,
  BAB_EZZOUAR_PERIMETER,
  NEIGHBORING_COMMUNES,
  formatLatLng,
  localToLatLng,
} from "../geospatial/GeoReference";
import { useUrbanStore } from "../store/useUrbanStore";

function latLngToWorldPx(lat: number, lng: number, zoom: number): [number, number] {
  const scale = 256 * Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * scale;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const clampedSin = Math.max(-0.9999, Math.min(0.9999, sinLat));
  const y =
    (0.5 - Math.log((1 + clampedSin) / (1 - clampedSin)) / (4 * Math.PI)) * scale;
  return [x, y];
}

function worldPxToLatLng(px: number, py: number, zoom: number): [number, number] {
  const scale = 256 * Math.pow(2, zoom);
  const lng = (px / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * py) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return [Number(lat.toFixed(6)), Number(lng.toFixed(6))];
}

interface MapsDirectWidgetProps {
  compact?: boolean;
  onValidPick?: (lat: number, lng: number, x: number, z: number) => void;
}

export function MapsDirectWidget({
  compact = false,
  onValidPick,
}: MapsDirectWidgetProps) {
  const assets = useUrbanStore((state) => state.assets);
  const problems = useUrbanStore((state) => state.problems);
  const activeGpsTarget = useUrbanStore((state) => state.activeGpsTarget);
  const gpsVerificationStatus = useUrbanStore(
    (state) => state.gpsVerificationStatus
  );
  const goToGpsDirect = useUrbanStore((state) => state.goToGpsDirect);
  const selectAsset = useUrbanStore((state) => state.selectAsset);
  const selectProblem = useUrbanStore((state) => state.selectProblem);

  const [zoom, setZoom] = useState(compact ? 14 : 14);
  const [center, setCenter] = useState<{ lat: number; lng: number }>({
    lat: BAB_EZZOUAR_PERIMETER.originWgs84.lat,
    lng: BAB_EZZOUAR_PERIMETER.originWgs84.lng,
  });
  const [manualInput, setManualInput] = useState("36.71846, 3.19024");
  const [geoLoading, setGeoLoading] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    startWorldX: number;
    startWorldY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    startWorldX: 0,
    startWorldY: 0,
  });

  const [measuredWidth, setMeasuredWidth] = useState(compact ? 350 : 388);
  const width = measuredWidth;
  const height = compact ? 220 : 290;

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 120) setMeasuredWidth(next);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const [centerWx, centerWy] = useMemo(
    () => latLngToWorldPx(center.lat, center.lng, zoom),
    [center.lat, center.lng, zoom]
  );

  // Compute visible OSM tiles
  const tiles = useMemo(() => {
    const minTileX = Math.floor((centerWx - width / 2) / 256);
    const maxTileX = Math.floor((centerWx + width / 2) / 256);
    const minTileY = Math.floor((centerWy - height / 2) / 256);
    const maxTileY = Math.floor((centerWy + height / 2) / 256);
    const maxIndex = Math.pow(2, zoom);
    const list: { key: string; url: string; left: number; top: number }[] = [];

    for (let tx = minTileX; tx <= maxTileX; tx++) {
      for (let ty = minTileY; ty <= maxTileY; ty++) {
        if (ty < 0 || ty >= maxIndex) continue;
        const wrappedTx = ((tx % maxIndex) + maxIndex) % maxIndex;
        list.push({
          key: `${zoom}-${tx}-${ty}`,
          url: `https://tile.openstreetmap.org/${zoom}/${wrappedTx}/${ty}.png`,
          left: tx * 256 - (centerWx - width / 2),
          top: ty * 256 - (centerWy - height / 2),
        });
      }
    }
    return list;
  }, [centerWx, centerWy, width, height, zoom]);

  const toScreen = useCallback(
    (lat: number, lng: number): [number, number] => {
      const [wx, wy] = latLngToWorldPx(lat, lng, zoom);
      return [wx - (centerWx - width / 2), wy - (centerWy - height / 2)];
    },
    [centerWx, centerWy, zoom, width, height]
  );

  // Polygon points for Bab Ezzouar Commune
  const communePolyPoints = useMemo(
    () =>
      BAB_EZZOUAR_COMMUNE_POLYGON.map(([lat, lng]) =>
        toScreen(lat, lng).join(",")
      ).join(" "),
    [toScreen]
  );

  // 3D modeled 600x600m bounds rectangle inside Bab Ezzouar
  const sectorRectPoints = useMemo(() => {
    const { minX, maxX, minZ, maxZ } = BAB_EZZOUAR_PERIMETER.boundsMeters;
    const nw = localToLatLng(minX, minZ);
    const ne = localToLatLng(maxX, minZ);
    const se = localToLatLng(maxX, maxZ);
    const sw = localToLatLng(minX, maxZ);
    return [nw, ne, se, sw]
      .map((c) => toScreen(c.lat, c.lng).join(","))
      .join(" ");
  }, [toScreen]);

  const triggerGps = (lat: number, lng: number, label?: string) => {
    setManualInput(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    const res = goToGpsDirect(lat, lng, label);
    if (res.valid) {
      setCenter({ lat: res.lat, lng: res.lng });
      if (onValidPick) {
        onValidPick(res.lat, res.lng, res.localCoords[0], res.localCoords[1]);
      }
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = manualInput
      .split(/[\s,;]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n));
    if (parts.length >= 2) {
      triggerGps(parts[0], parts[1], "GPS manuel");
    } else {
      triggerGps(Number.NaN, Number.NaN);
    }
  };

  const handleMyLocation = () => {
    if (!navigator.geolocation) {
      triggerGps(36.7538, 3.0588, "Position non disponible");
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        triggerGps(pos.coords.latitude, pos.coords.longitude, "Ma position GPS");
      },
      () => {
        setGeoLoading(false);
        // If geolocation permission denied, keep user aware without silent jump
        goToGpsDirect(Number.NaN, Number.NaN, "Géolocalisation refusée");
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragRef.current.moved) return;
    if (!viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const wx = centerWx - width / 2 + sx;
    const wy = centerWy - height / 2 + sy;
    const [lat, lng] = worldPxToLatLng(wx, wy, zoom);
    triggerGps(lat, lng, "Clic carte Maps Direct");
  };

  return (
    <div className="maps-direct-card">
      {/* Manual GPS Input + Direct Go-To */}
      <form className="maps-gps-bar" onSubmit={handleManualSubmit}>
        <input
          type="text"
          className="field-input maps-gps-input"
          value={manualInput}
          onChange={(e) => setManualInput(e.target.value)}
          placeholder="Lat, Lng (ex: 36.7222, 3.1856)"
          aria-label="Coordonnées GPS directes"
        />
        <button type="submit" className="btn-burgundy-sm">
          <Navigation size={12} />
          <span>Aller GPS</span>
        </button>
        <button
          type="button"
          className="btn-charcoal-sm"
          title="Utiliser ma position GPS actuelle"
          onClick={handleMyLocation}
          disabled={geoLoading}
        >
          <LocateFixed size={13} />
        </button>
      </form>

      {/* AI Geofence Status Banner */}
      {gpsVerificationStatus && (
        <div
          className={`gps-ai-banner ${
            gpsVerificationStatus.valid ? "valid" : "rejected"
          }`}
          role="status"
        >
          {gpsVerificationStatus.valid ? (
            <CheckCircle2 size={14} className="gps-ai-icon" />
          ) : (
            <AlertTriangle size={14} className="gps-ai-icon" />
          )}
          <span>{gpsVerificationStatus.message}</span>
        </div>
      )}

      {/* Interactive Slippy Map (OSM + Vector Overlay) */}
      <div
        ref={viewportRef}
        className="maps-viewport"
        style={{ height }}
        onPointerDown={(e) => {
          dragRef.current = {
            active: true,
            moved: false,
            startX: e.clientX,
            startY: e.clientY,
            startWorldX: centerWx,
            startWorldY: centerWy,
          };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.startX;
          const dy = e.clientY - dragRef.current.startY;
          if (Math.hypot(dx, dy) > 4) {
            dragRef.current.moved = true;
          }
          const [lat, lng] = worldPxToLatLng(
            dragRef.current.startWorldX - dx,
            dragRef.current.startWorldY - dy,
            zoom
          );
          setCenter({ lat, lng });
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
        }}
        onClick={handleMapClick}
      >
        {/* OSM Tile Layer */}
        <div className="maps-tile-layer" aria-hidden="true">
          {tiles.map((t) => (
            <img
              key={t.key}
              src={t.url}
              alt=""
              width={256}
              height={256}
              draggable={false}
              className="maps-tile-img"
              style={{ left: t.left, top: t.top }}
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          ))}
        </div>

        {/* Geographic SVG Overlay: Bab Ezzouar Polygon, 3D Core, Problems, Neighbors & Active GPS */}
        <svg
          className="maps-svg-overlay"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
        >
          {/* Valid Bab Ezzouar Commune Polygon */}
          <polygon
            points={communePolyPoints}
            fill="rgba(16, 185, 129, 0.10)"
            stroke="#10b981"
            strokeWidth="2.2"
            strokeDasharray="6 3"
          />

          {/* Modeled 3D 600x600 m Core */}
          <polygon
            points={sectorRectPoints}
            fill="rgba(145, 0, 41, 0.14)"
            stroke="#e11d48"
            strokeWidth="2"
          />

          {/* Neighboring Communes (outside Bab Ezzouar) */}
          {NEIGHBORING_COMMUNES.map((nc) => {
            const [sx, sy] = toScreen(nc.lat, nc.lng);
            if (sx < -60 || sx > width + 60 || sy < -30 || sy > height + 30) {
              return null;
            }
            return (
              <g key={nc.name} transform={`translate(${sx}, ${sy})`}>
                <circle r="4" fill="#94a3b8" />
                <rect
                  x="-46"
                  y="-22"
                  width="92"
                  height="16"
                  rx="4"
                  fill="rgba(15, 23, 42, 0.85)"
                />
                <text
                  y="-11"
                  textAnchor="middle"
                  fill="#fca5a5"
                  fontSize="9.5"
                  fontWeight="700"
                >
                  {nc.name} (Hors zone)
                </text>
              </g>
            );
          })}

          {/* Major Bab Ezzouar Landmarks */}
          {assets
            .filter(
              (a) =>
                a.asset_type === "building" &&
                (a.metadata?.landmark || a.metadata?.shape === "cfpa_rotunda")
            )
            .map((lm) => {
              const [sx, sy] = toScreen(lm.geo.lat, lm.geo.lng);
              if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) {
                return null;
              }
              return (
                <g
                  key={lm.asset_id}
                  transform={`translate(${sx}, ${sy})`}
                  className="maps-problem-dot"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    selectAsset(lm.asset_id);
                    triggerGps(lm.geo.lat, lm.geo.lng, lm.name);
                  }}
                >
                  <rect
                    x="-5"
                    y="-5"
                    width="10"
                    height="10"
                    rx="2"
                    fill="#f59e0b"
                    stroke="#ffffff"
                    strokeWidth="1.4"
                  />
                </g>
              );
            })}

          {/* Verified Problems Markers */}
          {problems.map((p) => {
            const pLat = p.lat ?? localToLatLng(p.position[0], p.position[2]).lat;
            const pLng = p.lng ?? localToLatLng(p.position[0], p.position[2]).lng;
            const [sx, sy] = toScreen(pLat, pLng);
            if (sx < -10 || sx > width + 10 || sy < -10 || sy > height + 10) {
              return null;
            }
            return (
              <circle
                key={p.id}
                cx={sx}
                cy={sy}
                r="4.2"
                fill={p.resolved ? "#10b981" : "#e11d48"}
                stroke="#ffffff"
                strokeWidth="1.2"
                className="maps-problem-dot"
                onClick={(ev) => {
                  ev.stopPropagation();
                  selectProblem(p.id, true);
                }}
              />
            );
          })}

          {/* Active GPS Target Pin */}
          {activeGpsTarget &&
            (() => {
              const [sx, sy] = toScreen(activeGpsTarget.lat, activeGpsTarget.lng);
              return (
                <g transform={`translate(${sx}, ${sy})`}>
                  <circle r="10" fill="rgba(56, 189, 248, 0.25)" stroke="#38bdf8" strokeWidth="2" />
                  <circle r="4" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
                </g>
              );
            })()}
        </svg>

        {/* Map Zoom & Recenter Controls */}
        <div
          className="maps-controls"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="maps-ctrl-btn"
            aria-label="Zoom avant"
            onClick={() => setZoom((z) => Math.min(18, z + 1))}
          >
            <Plus size={13} />
          </button>
          <button
            type="button"
            className="maps-ctrl-btn"
            aria-label="Zoom arrière"
            onClick={() => setZoom((z) => Math.max(11, z - 1))}
          >
            <Minus size={13} />
          </button>
          <button
            type="button"
            className="maps-ctrl-btn"
            aria-label="Recentrer sur Bab Ezzouar"
            onClick={() => {
              setZoom(14);
              setCenter({
                lat: BAB_EZZOUAR_PERIMETER.originWgs84.lat,
                lng: BAB_EZZOUAR_PERIMETER.originWgs84.lng,
              });
            }}
          >
            <Compass size={13} />
          </button>
        </div>

        <div className="maps-legend">
          <span>
            <i style={{ background: "#10b981" }} /> Bab Ezzouar
          </span>
          <span>
            <i style={{ background: "#e11d48" }} /> Secteur 3D
          </span>
          <span>
            <i style={{ background: "#38bdf8" }} /> GPS actif
          </span>
        </div>
      </div>

      {/* Quick GPS Presets (Inside vs Outside Bab Ezzouar to test AI Geofence) */}
      <div className="maps-quick-row">
        <button
          type="button"
          className="maps-quick-chip valid"
          onClick={() =>
            triggerGps(36.713204, 3.179281, "Campus USTHB (Bab Ezzouar)")
          }
        >
          <MapPin size={11} />
          <span>USTHB Campus</span>
        </button>
        <button
          type="button"
          className="maps-quick-chip valid"
          onClick={() =>
            triggerGps(36.71436, 3.17862, "Auditorium & Grand Lac USTHB")
          }
        >
          <MapPin size={11} />
          <span>Auditorium USTHB</span>
        </button>
        <button
          type="button"
          className="maps-quick-chip valid"
          onClick={() => triggerGps(36.72, 3.1882, "Cité 8 Mai 1945 (Centre)")}
        >
          <MapPin size={11} />
          <span>Cité 8 Mai Centre</span>
        </button>
        <button
          type="button"
          className="maps-quick-chip valid"
          onClick={() =>
            triggerGps(
              36.71846262877101,
              3.1902362190940736,
              "CFPA Ben Mahdi Lounès"
            )
          }
        >
          <MapPin size={11} />
          <span>CFPA Ben Mahdi</span>
        </button>
        <button
          type="button"
          className="maps-quick-chip outside"
          onClick={() => triggerGps(36.7689, 3.0588, "Alger Centre")}
        >
          <AlertTriangle size={11} />
          <span>Test hors zone (Alger)</span>
        </button>
        <button
          type="button"
          className="maps-quick-chip outside"
          onClick={() => triggerGps(36.713, 3.2245, "Dar El Beïda")}
        >
          <AlertTriangle size={11} />
          <span>Test hors zone (Dar El Beïda)</span>
        </button>
      </div>

      {activeGpsTarget && (
        <div className="micro-note">
          Cible active : <strong>{formatLatLng(activeGpsTarget.lat, activeGpsTarget.lng)}</strong>{" "}
          → Local [{activeGpsTarget.x} m, {activeGpsTarget.z} m]
        </div>
      )}
    </div>
  );
}
