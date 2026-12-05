import {
  Building2,
  Compass,
  Lightbulb,
  MapPin,
  Route,
  Trash2,
  Trees,
} from "lucide-react";
import type { CityLayerKey } from "../assets/asset.types";
import { assetTypeToLayer } from "../core/AssetRegistry";
import { useUrbanStore } from "../store/useUrbanStore";

const LAYER_ITEMS: {
  key: CityLayerKey;
  label: string;
  sublabel: string;
  icon: typeof Building2;
}[] = [
  {
    key: "boundaries",
    label: "Limites territoriales",
    sublabel: "Commune · Daïra · Wilaya & bornes",
    icon: Compass,
  },
  {
    key: "roads",
    label: "Voirie & trottoirs",
    sublabel: "Rues, carrefours & îlots piétons",
    icon: Route,
  },
  {
    key: "buildings",
    label: "Bâtiments",
    sublabel: "Emprises au sol & étages vérifiés",
    icon: Building2,
  },
  {
    key: "street_lights",
    label: "Éclairage public",
    sublabel: "Candélabres & points lumineux",
    icon: Lightbulb,
  },
  {
    key: "waste_bins",
    label: "Propreté urbaine",
    sublabel: "Points de collecte & conteneurs",
    icon: Trash2,
  },
  {
    key: "equipment",
    label: "Équipements & espaces publics",
    sublabel: "Places, espaces verts, arbres & capteurs",
    icon: Trees,
  },
  {
    key: "problems",
    label: "Signalements vérifiés",
    sublabel: "Anomalies géolocalisées sur terrain",
    icon: MapPin,
  },
];

export function CityLayers() {
  const assets = useUrbanStore((state) => state.assets);
  const problems = useUrbanStore((state) => state.problems);
  const layers = useUrbanStore((state) => state.layers);
  const toggleLayer = useUrbanStore((state) => state.toggleLayer);

  return (
    <div className="tab-pane">
      <div className="micro-note">
        Calques géoréférencés activables du jumeau numérique 3D (données vérifiables, sans trafic simulé).
      </div>
      <div className="layer-grid">
        {LAYER_ITEMS.map(({ key, label, sublabel, icon: Icon }) => {
          const enabled = layers[key];
          const rawCount =
            key === "boundaries"
              ? 4
              : key === "problems"
                ? problems.length
                : assets.filter((asset) => assetTypeToLayer(asset.asset_type) === key)
                    .length;
          const count = rawCount.toString().padStart(2, "0");

          return (
            <button
              key={key}
              type="button"
              className={`layer-row ${enabled ? "enabled" : "disabled"}`}
              onClick={() => toggleLayer(key)}
            >
              <span className="layer-left">
                <Icon size={14} />
                <span className="layer-text-col">
                  <span>{label}</span>
                  <small className="layer-sublabel">{sublabel}</small>
                </span>
              </span>
              <span className="layer-right">
                <span className="layer-count">{count}</span>
                <span className="layer-switch">
                  {enabled ? "ACTIF" : "MASQUÉ"}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
